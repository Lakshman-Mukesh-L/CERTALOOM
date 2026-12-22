import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileUp, Sparkles, X } from 'lucide-react';
import {
  CREDENTIAL_TYPES,
  CREDENTIAL_TYPE_LABELS,
  DEFAULT_CERTIFICATE_CATEGORIES,
  certificateInputSchema,
  validateFileMetadata,
  type Certificate,
  type CertificateInput,
} from '@certaloom/shared';
import { createCertificate, extractMetadata, updateCertificate, uploadCertificate } from '@certaloom/services';
import { Button, Input, Select, Textarea } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

interface CertificateFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (certificate: Certificate) => void;
  initialCertificate?: Certificate | null;
}

export function CertificateFormModal({
  open,
  onClose,
  onSaved,
  initialCertificate,
}: CertificateFormModalProps) {
  const { user } = useAuth();
  const isEditing = Boolean(initialCertificate);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CertificateInput>({
    resolver: zodResolver(certificateInputSchema),
    defaultValues: {
      title: '',
      issuer: '',
      description: '',
      category: 'Software Development',
      credential_type: 'certification',
      credential_id: '',
      issue_date: '',
      expiry_date: '',
      credential_url: '',
      visibility: 'private',
      verification_status: 'unverified',
      metadata_source: 'manual',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSelectedFile(null);
    setFileError(null);
    setSubmitError(null);
    setAiNotice(null);
    setRawText('');
    setAiConsent(false);

    if (initialCertificate) {
      reset({
        title: initialCertificate.title,
        issuer: initialCertificate.issuer,
        description: initialCertificate.description ?? '',
        category: initialCertificate.category,
        credential_type: initialCertificate.credential_type,
        credential_id: initialCertificate.credential_id ?? '',
        issue_date: initialCertificate.issue_date ?? '',
        expiry_date: initialCertificate.expiry_date ?? '',
        credential_url: initialCertificate.credential_url ?? '',
        visibility: initialCertificate.visibility,
        verification_status: initialCertificate.verification_status,
        metadata_source: initialCertificate.metadata_source,
      });
    } else {
      reset({
        title: '',
        issuer: '',
        description: '',
        category: 'Software Development',
        credential_type: 'certification',
        credential_id: '',
        issue_date: '',
        expiry_date: '',
        credential_url: '',
        visibility: 'private',
        verification_status: 'unverified',
        metadata_source: 'manual',
      });
    }
  }, [open, initialCertificate, reset]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setFileError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const check = validateFileMetadata({ name: file.name, size: file.size, type: file.type });
    if (!check.valid) {
      setFileError(check.error);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleAIExtract = async () => {
    if (!rawText.trim() || !aiConsent) return;
    setExtracting(true);
    setAiNotice(null);
    try {
      const result = await extractMetadata(supabase, rawText);
      const m = result.metadata;
      if (m.title) setValue('title', m.title, { shouldValidate: true });
      if (m.issuer) setValue('issuer', m.issuer, { shouldValidate: true });
      if (m.credentialId) setValue('credential_id', m.credentialId);
      if (m.issueDate) setValue('issue_date', m.issueDate);
      if (m.expiryDate) setValue('expiry_date', m.expiryDate);
      if (m.credentialUrl) setValue('credential_url', m.credentialUrl);
      if (m.suggestedCategory) setValue('category', m.suggestedCategory);
      setValue('metadata_source', 'ai');

      setAiNotice(
        `Extracted via ${result.provider} (confidence ${Math.round(m.confidence * 100)}%). Review all fields before saving.`
      );
    } catch {
      setAiNotice('Extraction failed safely. Please enter certificate details manually.');
    } finally {
      setExtracting(false);
    }
  };

  const onSubmit = async (values: CertificateInput) => {
    if (!user) return;
    setSubmitError(null);

    try {
      const certificateId = initialCertificate?.id ?? crypto.randomUUID();
      let fileInfo: {
        file_path?: string | null;
        file_type?: Certificate['file_type'];
        file_name?: string | null;
        file_size_bytes?: number | null;
      } = {};

      if (selectedFile) {
        const uploaded = await uploadCertificate(supabase, user.id, certificateId, selectedFile);
        fileInfo = {
          file_path: uploaded.path,
          file_type: uploaded.fileType,
          file_name: uploaded.fileName,
          file_size_bytes: uploaded.fileSizeBytes,
        };
      }

      const saved = isEditing && initialCertificate
        ? await updateCertificate(supabase, user.id, initialCertificate.id, {
            ...values,
            ...(selectedFile ? fileInfo : {}),
          })
        : await createCertificate(supabase, user.id, {
            ...values,
            id: certificateId,
            ...fileInfo,
          });

      onSaved(saved);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save certificate.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {isEditing ? 'Edit Certificate' : 'Add Certificate'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload your original document and verify all metadata before saving.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6">
          {submitError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {submitError}
            </div>
          )}

          {/* File upload */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Certificate file (PDF, PNG, JPG — max 10 MB)
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500">
              <FileUp className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                  {selectedFile
                    ? selectedFile.name
                    : initialCertificate?.file_name
                    ? `Current: ${initialCertificate.file_name} (click to replace)`
                    : 'Click to select a certificate file'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Stored privately in your isolated folder.
                </p>
              </div>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {fileError && <p className="text-xs text-rose-600 dark:text-rose-400">{fileError}</p>}
          </div>

          {/* Optional AI Assist */}
          {!isEditing && (
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-900 dark:text-indigo-200">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                AI Metadata Assist (optional)
              </div>
              <p className="mt-1 text-xs text-indigo-800/80 dark:text-indigo-300/80">
                Paste text copied from your certificate to pre-fill fields. Unknown values stay empty.
              </p>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={3}
                placeholder="Paste certificate text here..."
                className="mt-2.5 w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={aiConsent}
                    onChange={(e) => setAiConsent(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  I consent to sending this text to the AI extraction service.
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!rawText.trim() || !aiConsent}
                  loading={extracting}
                  onClick={handleAIExtract}
                >
                  Extract fields
                </Button>
              </div>
              {aiNotice && (
                <p className="mt-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  {aiNotice}
                </p>
              )}
            </div>
          )}

          {/* Metadata fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Certificate title *"
              placeholder="AWS Certified Solutions Architect"
              error={errors.title?.message}
              {...register('title')}
            />
            <Input
              label="Issuing organization *"
              placeholder="Amazon Web Services"
              error={errors.issuer?.message}
              {...register('issuer')}
            />
            <Select
              label="Category *"
              error={errors.category?.message}
              {...register('category')}
            >
              {DEFAULT_CERTIFICATE_CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Select
              label="Credential type"
              error={errors.credential_type?.message}
              {...register('credential_type')}
            >
              {CREDENTIAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {CREDENTIAL_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
            <Input
              label="Credential ID"
              placeholder="e.g. AWS-ASA-12345"
              error={errors.credential_id?.message}
              {...register('credential_id')}
            />
            <Input
              label="Verification URL"
              type="url"
              placeholder="https://verify.example.com/..."
              error={errors.credential_url?.message}
              {...register('credential_url')}
            />
            <Input
              label="Issue date"
              type="date"
              error={errors.issue_date?.message}
              {...register('issue_date')}
            />
            <Input
              label="Expiry date"
              type="date"
              error={errors.expiry_date?.message}
              {...register('expiry_date')}
            />
            <Select label="Visibility" {...register('visibility')}>
              <option value="private">Private (only you)</option>
              <option value="public">Public (portfolio-ready)</option>
            </Select>
            <Select label="Verification status" {...register('verification_status')}>
              <option value="unverified">Unverified</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>

          <Textarea
            label="Description"
            placeholder="Skills covered, coursework notes, or exam details..."
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEditing ? 'Save changes' : 'Save certificate'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
