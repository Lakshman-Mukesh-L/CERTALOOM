import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, CalendarClock, Plus, Upload } from 'lucide-react';
import { formatDate } from '@certaloom/shared';
import { getDashboardStats } from '@certaloom/services';
import { Badge, Button } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { CertificateFormModal } from '../components/CertificateFormModal';

function daysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function describeAction(action: string): string {
  const verb = action.split('.').pop() ?? action;
  const map: Record<string, string> = {
    created: 'Added',
    updated: 'Edited',
    deleted: 'Deleted',
    downloaded: 'Downloaded',
    viewed: 'Opened',
  };
  return map[verb] ?? verb.charAt(0).toUpperCase() + verb.slice(1);
}

export function DashboardPage() {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data: stats, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-stats', user?.id],
    queryFn: () => getDashboardStats(supabase),
    enabled: Boolean(user),
  });

  const handleSaved = () => {
    void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    void queryClient.invalidateQueries({ queryKey: ['certificates'] });
  };

  const firstName = profile?.full_name?.split(' ')[0];
  const total = stats?.totalCertificates ?? 0;
  const isEmpty = !isLoading && !error && total === 0;
  const maxCategory = Math.max(1, ...(stats?.byCategory ?? []).map((c) => c.count));

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="mt-1.5 text-muted">
            {firstName ? `Good to see you, ${firstName}. ` : ''}Here is where your credentials stand today.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add certificate
        </Button>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C42B1C]/30 bg-[#FDECEA] p-4 text-sm text-[#A82417] dark:bg-[#FF7A6B]/10 dark:text-[#FF7A6B]">
          <span>Your overview could not load. Check your connection and try again.</span>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}

      {isEmpty ? (
        <section className="frame-double rounded-[2px] px-6 py-14 text-center sm:px-12">
          <Upload className="mx-auto h-8 w-8" aria-hidden="true" />
          <h2 className="mt-5 font-serif text-2xl tracking-display">Your vault is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">
            Add the first certificate you have to hand. Upload the PDF or image, check the details, and it is saved as
            a record only you can see.
          </p>
          <Button className="mt-7" onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add your first certificate
          </Button>
        </section>
      ) : (
        <>
          {/* Figures: one ruled strip, not four boxes. */}
          <section aria-label="Vault totals" className="grid grid-cols-2 border-y border-rule md:grid-cols-4">
            {[
              { label: 'Certificates', value: stats?.totalCertificates },
              { label: 'Verified', value: stats?.verifiedCount },
              { label: 'Expiring in 60 days', value: stats?.expiringSoonCount },
              { label: 'Categories', value: stats?.categoriesCount },
            ].map((figure, i) => (
              <div
                key={figure.label}
                className={[
                  'px-1 py-5 md:px-6',
                  i % 2 === 1 ? 'border-l border-rule pl-5' : '',
                  i >= 2 ? 'border-t border-rule md:border-t-0' : '',
                  i === 2 ? 'md:border-l md:pl-6' : '',
                  i === 0 ? 'md:pl-0' : '',
                ].join(' ')}
              >
                <p className="figures font-serif text-4xl leading-none">
                  {isLoading ? <span className="inline-block h-9 w-10 animate-pulse rounded bg-wash" /> : figure.value ?? 0}
                </p>
                <p className="mt-2 text-sm text-muted">{figure.label}</p>
              </div>
            ))}
          </section>

          {/* The focal point: anything that needs renewing. */}
          <section aria-labelledby="attention-heading">
            <h2 id="attention-heading" className="mb-4 text-lg font-semibold">
              Needs renewal soon
            </h2>
            {stats && stats.expiringSoon.length > 0 ? (
              <ul className="divide-y divide-rule rounded-lg border border-ink">
                {stats.expiringSoon.map((cert) => {
                  const days = daysUntil(cert.expiry_date);
                  return (
                    <li key={cert.id}>
                      <Link
                        to={`/vault/${cert.id}`}
                        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-wash"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{cert.title}</p>
                          <p className="truncate text-sm text-muted">
                            {cert.issuer}, expires {formatDate(cert.expiry_date)}
                          </p>
                        </div>
                        <Badge variant="warning" className="figures">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                          {days === 0 ? 'Expires today' : `${days} day${days === 1 ? '' : 's'} left`}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="flex items-center gap-3 rounded-lg border border-rule px-5 py-4 text-sm text-muted">
                <BadgeCheck className="h-5 w-5 shrink-0 text-seal" aria-hidden="true" />
                {isLoading ? 'Checking expiry dates…' : 'Nothing in your vault expires in the next 60 days.'}
              </p>
            )}
          </section>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14">
            <section aria-labelledby="recent-heading" className="min-w-0">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 id="recent-heading" className="text-lg font-semibold">
                  Recently added
                </h2>
                <Link to="/vault" className="inline-flex items-center gap-1 text-sm font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                  See all
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="divide-y divide-rule border-y border-rule">
                {(stats?.recentCertificates ?? []).map((cert) => (
                  <li key={cert.id}>
                    <Link
                      to={`/vault/${cert.id}`}
                      className="-mx-2 flex items-center justify-between gap-4 rounded px-2 py-3.5 transition-colors hover:bg-wash"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{cert.title}</p>
                        <p className="truncate text-sm text-muted">
                          {cert.issuer}, issued {formatDate(cert.issue_date)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm text-muted">{cert.category}</span>
                    </Link>
                  </li>
                ))}
                {isLoading && (
                  <li className="py-4">
                    <span className="block h-4 w-2/3 animate-pulse rounded bg-wash" />
                  </li>
                )}
              </ul>

              {stats && stats.byCategory.length > 0 && (
                <div className="mt-10">
                  <h2 className="text-lg font-semibold">Where your certificates sit</h2>
                  <p className="mt-1 text-sm text-muted">Number of certificates in each category.</p>
                  <ul className="mt-5 space-y-3">
                    {stats.byCategory.map((row) => (
                      <li key={row.category} className="grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-4 text-sm">
                        <span className="truncate">{row.category}</span>
                        <span className="h-2 rounded-full bg-wash" aria-hidden="true">
                          <span className="block h-2 rounded-full bg-ink" style={{ width: `${(row.count / maxCategory) * 100}%` }} />
                        </span>
                        <span className="figures text-right font-medium">{row.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section aria-labelledby="activity-heading">
              <h2 id="activity-heading" className="mb-4 text-lg font-semibold">
                Activity
              </h2>
              {stats && stats.recentActivity.length > 0 ? (
                <ol className="relative space-y-5 border-l border-rule pl-5">
                  {stats.recentActivity.map((log) => (
                    <li key={log.id} className="relative">
                      <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-ink ring-4 ring-paper" aria-hidden="true" />
                      <p className="text-sm">
                        <span className="font-medium">{describeAction(log.action)}</span>{' '}
                        <span className="text-muted">{String(log.metadata?.title ?? 'a certificate')}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{formatDate(log.created_at)}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted">
                  {isLoading ? 'Loading activity…' : 'Adding, editing or downloading a certificate is recorded here.'}
                </p>
              )}
            </section>
          </div>
        </>
      )}

      <CertificateFormModal open={uploadOpen} onClose={() => setUploadOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
