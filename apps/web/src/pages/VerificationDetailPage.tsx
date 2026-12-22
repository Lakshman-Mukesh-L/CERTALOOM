import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, FileUp } from 'lucide-react';
import {
  CREDENTIAL_VERIFICATION_LABELS,
  EVIDENCE_TYPE_LABELS,
  formatBytes,
  formatDate,
} from '@certaloom/shared';
import {
  attachEvidenceFile,
  attachEvidenceLink,
  getSignedFileUrl,
  getVerificationRequestById,
  resubmitVerificationRequest,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { statusBadgeVariant } from './VerificationPage';

export function VerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const { data: req, isLoading } = useQuery({
    queryKey: ['verification-request', id],
    queryFn: () => getVerificationRequestById(supabase, id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading...</div>;
  if (!req) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          Verification request not found or you do not have permission to view it.
        </CardContent>
      </Card>
    );
  }

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['verification-request', id] });
    void queryClient.invalidateQueries({ queryKey: ['verification-requests'] });
  };

  const handleOpenFile = async (filePath: string) => {
    const url = await getSignedFileUrl(supabase, filePath);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleUploadEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      await attachEvidenceFile(supabase, user.id, req.id, 'supporting_document', file);
      setNotice('Supporting evidence uploaded securely.');
      refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to upload evidence.');
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !evidenceUrl.trim()) return;
    try {
      await attachEvidenceLink(supabase, user.id, req.id, {
        evidence_type: 'issuer_link',
        source_url: evidenceUrl.trim(),
      });
      setEvidenceUrl('');
      setNotice('Issuer evidence link attached.');
      refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to attach link.');
    }
  };

  const handleResubmit = async () => {
    if (!user) return;
    try {
      await resubmitVerificationRequest(supabase, user.id, req);
      setNotice('Request resubmitted for review.');
      refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Cannot resubmit.');
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/verification"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to verification
      </Link>

      {notice && (
        <div className="rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant={statusBadgeVariant(req.status)}>
              {CREDENTIAL_VERIFICATION_LABELS[req.status]}
            </Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Method: {req.verification_method.replace('_', ' ')}
            </span>
          </div>
          <CardTitle className="mt-2 text-2xl">{req.credential_title}</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {req.issuer_name} · Issued {formatDate(req.issue_date)}
            {req.verified_at ? ` · Verified ${formatDate(req.verified_at)}` : ''}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {req.reviewer_feedback && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <strong>Reviewer feedback:</strong> {req.reviewer_feedback}
            </div>
          )}

          {req.status === 'needs_information' && req.user_id === user?.id && (
            <Button onClick={handleResubmit}>Resubmit for review</Button>
          )}

          {req.issuer_verification_url && (
            <a
              href={req.issuer_verification_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
            >
              Official issuer verification URL <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Evidence ({req.evidence?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {req.evidence && req.evidence.length > 0 ? (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {req.evidence.map((ev) => (
                <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {ev.file_name ?? ev.source_url}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {EVIDENCE_TYPE_LABELS[ev.evidence_type]}
                      {ev.file_size_bytes ? ` · ${formatBytes(ev.file_size_bytes)}` : ''} ·{' '}
                      {formatDate(ev.created_at)}
                    </p>
                  </div>
                  {ev.file_path ? (
                    <Button size="sm" variant="outline" onClick={() => handleOpenFile(ev.file_path!)}>
                      View file
                    </Button>
                  ) : ev.source_url ? (
                    <a href={ev.source_url} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="outline">
                        Open link <ExternalLink className="h-3 w-3" />
                      </Button>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No evidence attached yet.</p>
          )}

          {req.user_id === user?.id && (
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <FileUp className="h-3.5 w-3.5" /> Add supporting file
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleUploadEvidence}
                  className="sr-only"
                />
              </label>

              <form onSubmit={handleAddLink} className="flex gap-2">
                <div className="flex-1">
                  <Input
                    type="url"
                    placeholder="Add issuer evidence URL (https://...)"
                    value={evidenceUrl}
                    onChange={(e) => setEvidenceUrl(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Add link
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verification history</CardTitle>
        </CardHeader>
        <CardContent>
          {req.events && req.events.length > 0 ? (
            <ul className="space-y-2.5 text-sm">
              {req.events.map((ev) => (
                <li key={ev.id} className="border-l-2 border-ink/40 pl-3">
                  <p className="font-medium text-slate-900 dark:text-white">
                    {ev.from_status ? `${ev.from_status} → ` : ''}
                    {ev.to_status}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Actor: {ev.actor_type} · {formatDate(ev.created_at)}
                    {ev.reason ? ` — ${ev.reason}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No history events recorded.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
