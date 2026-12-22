import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AppError,
  SIGNED_URL_EXPIRY_SECONDS,
  STORAGE_BUCKET,
  buildCertificateStoragePath,
  getFileExtension,
  mimeToCertificateFileType,
  validateFileMetadata,
  validateFileSignature,
  type CertificateFileType,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';

export interface UploadedFileInfo {
  path: string;
  fileType: CertificateFileType;
  fileName: string;
  fileSizeBytes: number;
}

export async function uploadCertificate(
  client: SupabaseClient,
  userId: string,
  certificateId: string,
  file: File
): Promise<UploadedFileInfo> {
  const metaCheck = validateFileMetadata({
    name: file.name,
    size: file.size,
    type: file.type,
  });

  if (!metaCheck.valid || !metaCheck.fileType) {
    throw new AppError(metaCheck.error ?? 'Invalid file.', 'INVALID_FILE', 400);
  }

  // Validate magic bytes (file signature)
  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const headerBytes = new Uint8Array(headerBuffer);
  if (!validateFileSignature(headerBytes, file.type)) {
    throw new AppError(
      'File contents do not match the declared file type.',
      'INVALID_FILE_SIGNATURE',
      400
    );
  }

  const ext = getFileExtension(file.name);
  const path = buildCertificateStoragePath(userId, certificateId, ext);

  const { error } = await client.storage.from(STORAGE_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: true,
  });

  if (error) throw normalizeError(error, 'Failed to upload certificate file.');

  return {
    path,
    fileType: metaCheck.fileType,
    fileName: file.name,
    fileSizeBytes: file.size,
  };
}

export async function getSignedFileUrl(
  client: SupabaseClient,
  filePath: string,
  expiresIn = SIGNED_URL_EXPIRY_SECONDS
): Promise<string> {
  const { data, error } = await client.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(filePath, expiresIn);

  if (error || !data?.signedUrl) {
    throw normalizeError(error, 'Unable to generate secure download link.');
  }

  return data.signedUrl;
}

export async function downloadCertificate(
  client: SupabaseClient,
  filePath: string
): Promise<Blob> {
  const { data, error } = await client.storage.from(STORAGE_BUCKET).download(filePath);
  if (error || !data) {
    throw normalizeError(error, 'Failed to download certificate file.');
  }
  return data;
}

export async function deleteCertificateFile(
  client: SupabaseClient,
  filePath: string,
  maxRetries = 2
): Promise<void> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const { error } = await client.storage.from(STORAGE_BUCKET).remove([filePath]);
    if (!error) return;
    lastError = error;

    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }

  throw normalizeError(lastError, 'Failed to delete certificate file from storage.');
}

export function getFileTypeFromMime(mimeType: string): CertificateFileType | null {
  return mimeToCertificateFileType(mimeType);
}
