import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import {
  LEARNING_STATUSES,
  LEARNING_STATUS_LABELS,
  calculateLearningSummary,
  formatDate,
  type LearningPlan,
  type LearningStatus,
} from '@certaloom/shared';
import {
  deleteLearningPlan,
  getCertificates,
  getLearningPlans,
  getSavedCertifications,
  unsaveCertification,
  updateLearningPlan,
} from '@certaloom/services';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function LearningPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['learning-plans', user?.id],
    queryFn: () => getLearningPlans(supabase),
    enabled: Boolean(user),
  });

  const { data: saved = [] } = useQuery({
    queryKey: ['saved-certifications', user?.id],
    queryFn: () => getSavedCertifications(supabase),
    enabled: Boolean(user),
  });

  const { data: vaultCerts = [] } = useQuery({
    queryKey: ['certificates', user?.id],
    queryFn: () => getCertificates(supabase),
    enabled: Boolean(user),
  });

  const summary = calculateLearningSummary(plans);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['learning-plans'] });
    void queryClient.invalidateQueries({ queryKey: ['saved-certifications'] });
  };

  const handleUpdate = async (plan: LearningPlan, patch: Record<string, unknown>) => {
    try {
      await updateLearningPlan(supabase, plan.id, patch);
      refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update learning plan.');
    }
  };

  const handleDelete = async (planId: string) => {
    if (!window.confirm('Remove this certification from your learning plan?')) return;
    await deleteLearningPlan(supabase, planId);
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">
            Learning plan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track progress, schedule exams, and connect completed credentials to your private Vault.
          </p>
        </div>
        <Link
          to="/explore"
          className="text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
        >
          Browse more certifications →
        </Link>
      </div>

      {notice && (
        <div className="rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {notice}
        </div>
      )}

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Metric label="Planned" value={summary.planned} />
        <Metric label="Active" value={summary.active} />
        <Metric label="Upcoming exams" value={summary.upcomingExams} />
        <Metric label="Completed" value={summary.completed} />
        <Metric label="Average progress" value={`${summary.averageProgress}%`} />
      </div>

      {summary.overdue > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          You have {summary.overdue} overdue target date{summary.overdue === 1 ? '' : 's'}. Review your active plans below.
        </div>
      )}

      {/* Learning Plans */}
      <Card>
        <CardHeader>
          <CardTitle>Active & planned certifications</CardTitle>
          <CardDescription>All learning notes and dates remain strictly private to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">Loading your plans...</p>
          ) : plans.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              No certifications in your learning plan yet. Visit Explore to add one.
            </p>
          ) : (
            <div className="space-y-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-3 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/explore/${plan.certification?.slug ?? ''}`}
                        className="text-base font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-white"
                      >
                        {plan.certification?.title ?? 'Certification'}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {plan.certification?.organization?.name ?? 'Unknown issuer'}
                        {plan.updated_at ? ` · Updated ${formatDate(plan.updated_at)}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(plan.id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400"
                      title="Remove plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400">Status</label>
                      <select
                        aria-label="Plan status"
                        value={plan.status}
                        onChange={(e) => handleUpdate(plan, { status: e.target.value as LearningStatus })}
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-paper px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {LEARNING_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {LEARNING_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400">Progress ({plan.progress}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={plan.progress}
                        onChange={(e) => handleUpdate(plan, { progress: Number(e.target.value) })}
                        className="mt-2 w-full accent-ink"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400">Target date</label>
                      <input
                        type="date"
                        value={plan.target_date ?? ''}
                        onChange={(e) => handleUpdate(plan, { target_date: e.target.value || null })}
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-paper px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400">Exam date</label>
                      <input
                        type="date"
                        value={plan.exam_date ?? ''}
                        onChange={(e) => handleUpdate(plan, { exam_date: e.target.value || null })}
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-paper px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  {/* Link completed certification to existing Certificate Vault entry (no duplicate creation) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Linked Vault certificate:</span>
                      <select
                        aria-label="Linked certificate"
                        value={plan.linked_certificate_id ?? ''}
                        onChange={(e) =>
                          handleUpdate(plan, {
                            linked_certificate_id: e.target.value || null,
                          })
                        }
                        className="h-7 rounded border border-slate-300 bg-paper px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="">None linked</option>
                        {vaultCerts.map((vc) => (
                          <option key={vc.id} value={vc.id}>
                            {vc.title} ({vc.issuer})
                          </option>
                        ))}
                      </select>
                    </div>
                    {plan.linked_certificate_id && (
                      <Link
                        to={`/vault/${plan.linked_certificate_id}`}
                        className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                      >
                        Open in Vault →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Saved Bookmarks */}
      <Card>
        <CardHeader>
          <CardTitle>Saved Certifications ({saved.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {saved.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No saved certifications yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {saved.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <Link
                      to={`/explore/${item.certification?.slug ?? ''}`}
                      className="font-medium text-slate-900 hover:underline hover:underline-offset-4 dark:text-white"
                    >
                      {item.certification?.title ?? 'Certification'}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.certification?.organization?.name ?? ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{item.certification?.difficulty ?? '—'}</Badge>
                    <button
                      onClick={async () => {
                        if (!user) return;
                        await unsaveCertification(supabase, user.id, item.certification_id);
                        refresh();
                      }}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="figures mt-1 font-serif text-3xl leading-none">{value}</p>
      </CardContent>
    </Card>
  );
}
