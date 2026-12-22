import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  FILE_SIGNATURES,
  MAX_FILE_SIZE_BYTES,
} from '../constants/index.js';
import type { CertificateFileType } from '../types/index.js';

export interface FileValidationResult {
  valid: boolean;
  error: string | null;
  fileType: CertificateFileType | null;
}

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function mimeToCertificateFileType(mimeType: string): CertificateFileType | null {
  switch (mimeType) {
    case 'application/pdf':
      return 'PDF';
    case 'image/png':
      return 'PNG';
    case 'image/jpeg':
      return 'JPG';
    default:
      return null;
  }
}

export function validateFileMetadata(file: {
  name: string;
  size: number;
  type: string;
}): FileValidationResult {
  if (!file.name || file.name.trim().length === 0) {
    return { valid: false, error: 'File name is missing.', fileType: null };
  }

  const ext = getFileExtension(file.name);
  if (!ALLOWED_FILE_EXTENSIONS.includes(ext as (typeof ALLOWED_FILE_EXTENSIONS)[number])) {
    return {
      valid: false,
      error: `Unsupported file extension ".${ext || 'unknown'}". Allowed: PDF, PNG, JPG, JPEG.`,
      fileType: null,
    };
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: `Unsupported file type "${file.type || 'unknown'}". Allowed: PDF, PNG, JPEG.`,
      fileType: null,
    };
  }

  if (file.size <= 0) {
    return { valid: false, error: 'File is empty.', fileType: null };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the maximum size of ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
      fileType: null,
    };
  }

  return {
    valid: true,
    error: null,
    fileType: mimeToCertificateFileType(file.type),
  };
}

export function validateFileSignature(bytes: Uint8Array, mimeType: string): boolean {
  const signatures = FILE_SIGNATURES[mimeType];
  if (!signatures) return false;

  return signatures.some((sig) => {
    if (bytes.length < sig.length) return false;
    return sig.every((byte, idx) => bytes[idx] === byte);
  });
}

export function sanitizeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildCertificateStoragePath(
  userId: string,
  certificateId: string,
  fileExtension: string
): string {
  const safeUser = sanitizeSegment(userId);
  const safeCert = sanitizeSegment(certificateId);
  const ext = fileExtension.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!safeUser || !safeCert) {
    throw new Error('Invalid user ID or certificate ID for storage path.');
  }

  const normalizedExt = ext === 'jpeg' ? 'jpg' : ext;
  if (!['pdf', 'png', 'jpg'].includes(normalizedExt)) {
    throw new Error(`Unsupported file extension: ${fileExtension}`);
  }

  return `${safeUser}/${safeCert}/original.${normalizedExt}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '—';
  const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function isExpiringWithinDays(expiryDate: string | null | undefined, days = 30): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = expiry.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function isExpired(expiryDate: string | null | undefined): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return expiry.getTime() < now.getTime();
}
