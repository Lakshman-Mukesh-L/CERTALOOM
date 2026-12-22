import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, FileUp, ShieldCheck } from 'lucide-react';
import {
  CREDENTIAL_VERIFICATION_LABELS,
  formatDate,
  type CredentialVerificationStatus,
} from '@certaloom/shared';
import {
  attachEvidenceFile,
  createVerificationRequest,
  getCertificates,
  getVerificationRequests,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function statusBadgeVariant(status: CredentialVerificationStatus) {
  if (status === 'verified') return 'success';
  if (status === 'rejected' || status === 'expired') return 'danger';
  if (status === 'needs_information' || status === 'under_review' || status === 'pending') return 'warning';
  return 'neutral';
}

export function VerificationPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedCertId, setSelectedCertId] = useState('');
  const [credentialTitle, setCredentialTitle] = useState('');
  const [issuerName, setIssuerName] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [verificationUrl, setVerificationUrl] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['verification-requests', user?.id],
    queryFn: () => getVerificationRequests(supabase),
    enabled: Boolean(user),
  });

  const { data: vaultCerts = [] } = useQuery({
    queryKey: ['certificates', user?.id],
    queryFn: () => getCertificates(supabase),
    enabled: Boolean(user),
  });

  const handleSelectVaultCert = (certId: string) => {
    setSelectedCertId(certId);
    const cert = vaultCerts.find((c) => c.id === certId);
    if (!cert) return;
    setCredentialTitle(cert.title);
    setIssuerName(cert.issuer);
    setIssueDate(cert.issue_date ?? '');
    setReferenceId(cert.credential_id ?? '');
    setVerificationUrl(cert.credential_url ?? '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const req = await createVerificationRequest(supabase, user.id, {
        certificate_id: selectedCertId || null,
        issuer_name: issuerName,
        credential_title: credentialTitle,
        issue_date: issueDate || null,
        credential_reference_id: referenceId || null,
        issuer_verification_url: verificationUrl || null,
      });

      if (evidenceFile) {
        await attachEvidenceFile(
          supabase,
          user.id,
          req.id,
          'certificate_file',
          evidenceFile,
          'Primary certificate evidence submitted with request.'
        );
      }

      setSelectedCertId('');
      setCredentialTitle('');
      setIssuerName('');
      setIssueDate('');
      setReferenceId('');
      setVerificationUrl('');
      setEvidenceFile(null);
      setMessage('Verification request submitted and queued for human review.');
      void queryClient.invalidateQueries({ queryKey: ['verification-requests'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to submit verification request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <ShieldCheck className="h-6 w-6 text-[#315B85]" />
            Credential Verification
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Submit earned credentials with evidence for transparent human review. Uploading a file never automatically marks a credential verified.
          </p>
        </div>

        <Link to="/showcase">
          <Button variant="outline" size="sm">
            Public Showcase
          </Button>
        </Link>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          {message}
        </div>
      )}

      {/* Submission Form */}
      <Card>
        <CardHeader>
          <CardTitle>Submit Credential for Verification</CardTitle>
          <CardDescription>Select an existing Vault certificate or enter credential details manually.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select
              label="Select from Certificate Vault (optional)"
              value={selectedCertId}
              onChange={(e) => handleSelectVaultCert(e.target.value)}
            >
              <option value="">Enter credential details manually</option>
              {vaultCerts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — {c.issuer}
                </option>
              ))}
            </Select>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Credential title *"
                value={credentialTitle}
                onChange={(e) => setCredentialTitle(e.target.value)}
                required
              />
              <Input
                label="Issuing organization *"
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
                required
              />
              <Input
                label="Issue date"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
              <Input
                label="Credential / Reference ID"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="Optional"
              />
              <div className="sm:col-span-2">
                <Input
                  label="Official issuer verification URL"
                  type="url"
                  value={verificationUrl}
                  onChange={(e) => setVerificationUrl(e.target.value)}
                  placeholder="https://..."
                  hint="If unavailable, the reviewer may mark the credential as Unable to Verify."
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <FileUp className="h-5 w-5 text-[#315B85]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                  {evidenceFile ? evidenceFile.name : 'Attach supporting evidence (PDF, PNG, JPG — max 10 MB)'}
                </p>
                <p className="text-xs text-slate-500">
                  Stored privately; accessible only to you and authorized reviewers.
                </p>
              </div>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>

            <div className="flex justify-end">
              <Button type="submit" loading={submitting}>
                Submit Verification Request
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Requests List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Verification Requests ({requests.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-6 text-sm text-slate-500">Loading requests...</p>
          ) : requests.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Clock className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              No verification requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {requests.map((req) => (
                <Link
                  key={req.id}
                  to={`/verification/${req.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 px-2 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                      {req.status === 'verified' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      {req.credential_title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {req.issuer_name} · Submitted {formatDate(req.submitted_at)}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(req.status)}>
                    {CREDENTIAL_VERIFICATION_LABELS[req.status]}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
