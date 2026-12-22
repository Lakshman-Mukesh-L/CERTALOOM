import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import {
  CREDENTIAL_VERIFICATION_LABELS,
  REVIEW_DECISION_STATUSES,
  formatDate,
  type CredentialVerificationRequest,
  type ReviewDecisionStatus,
} from '@certaloom/shared';
import {
  getUserRoles,
  getVerificationRequests,
  submitReviewerDecision,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Select, Textarea } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { statusBadgeVariant } from './VerificationPage';

export function ReviewerPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<CredentialVerificationRequest | null>(null);
  const [decision, setDecision] = useState<ReviewDecisionStatus>('under_review');
  const [reason, setReason] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: () => getUserRoles(supabase, user!.id),
    enabled: Boolean(user),
  });

  const isReviewer = roles.includes('moderator') || roles.includes('admin');

  const { data: requests = [] } = useQuery({
    queryKey: ['reviewer-requests'],
    queryFn: () => getVerificationRequests(supabase),
    enabled: isReviewer,
  });

  if (rolesLoading) return <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Checking permissions...</div>;

  if (!isReviewer) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-16 text-center">
          <ShieldAlert className="h-10 w-10 text-amber-500" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
            Reviewer authorization required
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Access to the verification review workspace is restricted to moderators and administrators via PostgreSQL RLS.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selected) return;
    setNotice(null);
    try {
      await submitReviewerDecision(supabase, user.id, selected, {
        decision,
        reason,
        reviewer_feedback: reason,
        internal_notes: internalNotes || null,
      });
      setReason('');
      setInternalNotes('');
      setSelected(null);
      setNotice(`Decision "${decision}" recorded and audited.`);
      void queryClient.invalidateQueries({ queryKey: ['reviewer-requests'] });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to record decision.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">
          Review queue
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Inspect evidence, document reasons, and record auditable verification decisions.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Verification Queue ({requests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No submissions in queue.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {requests.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{r.credential_title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {r.issuer_name} · {formatDate(r.submitted_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusBadgeVariant(r.status)}>
                        {CREDENTIAL_VERIFICATION_LABELS[r.status]}
                      </Badge>
                      <Link
                        to={`/verification/${r.id}`}
                        className="text-xs text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                      >
                        Evidence
                      </Link>
                      <Button size="sm" variant="secondary" onClick={() => setSelected(r)}>
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Record decision</CardTitle>
            <CardDescription>
              {selected ? `Reviewing: ${selected.credential_title}` : 'Select a submission from the queue.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selected ? (
              <form onSubmit={handleDecision} className="space-y-4">
                <Select
                  label="Decision"
                  value={decision}
                  onChange={(e) => setDecision(e.target.value as ReviewDecisionStatus)}
                >
                  {REVIEW_DECISION_STATUSES.map((d) => (
                    <option key={d} value={d}>
                      {CREDENTIAL_VERIFICATION_LABELS[d]}
                    </option>
                  ))}
                </Select>
                <Textarea
                  label="Reason / Feedback to user *"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  placeholder="Document evidence checked or reason for decision..."
                />
                <Textarea
                  label="Internal reviewer notes (never shown publicly)"
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                    Cancel
                  </Button>
                  <Button type="submit">Submit decision</Button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Pick a request on the left to begin review.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
