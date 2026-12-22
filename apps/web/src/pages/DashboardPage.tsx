import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Award,
  CheckCircle2,
  Clock,
  FolderKanban,
  Plus,
  Upload,
} from 'lucide-react';
import { formatDate } from '@certaloom/shared';
import { getDashboardStats } from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { CertificateFormModal } from '../components/CertificateFormModal';

export function DashboardPage() {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats', user?.id],
    queryFn: () => getDashboardStats(supabase),
    enabled: Boolean(user),
  });

  const handleSaved = () => {
    void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    void queryClient.invalidateQueries({ queryKey: ['certificates'] });
  };

  const greetingName = profile?.full_name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {greetingName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live overview of your certificate vault and recent activity.
          </p>
        </div>

        <Button onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" />
          Upload Certificate
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Unable to load dashboard metrics. Check that your Supabase migrations have been applied.
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Certificates"
          value={isLoading ? '—' : String(stats?.totalCertificates ?? 0)}
          icon={Award}
          accent="indigo"
        />
        <StatCard
          label="Verified"
          value={isLoading ? '—' : String(stats?.verifiedCount ?? 0)}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Expiring in 60 days"
          value={isLoading ? '—' : String(stats?.expiringSoonCount ?? 0)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Categories Covered"
          value={isLoading ? '—' : String(stats?.categoriesCount ?? 0)}
          icon={FolderKanban}
          accent="sky"
        />
      </div>

      {/* Charts & Recent */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Certificates by Category</CardTitle>
            <CardDescription>Distribution across your saved credentials</CardDescription>
          </CardHeader>
          <CardContent>
            {stats && stats.byCategory.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byCategory} margin={{ top: 8, right: 8, left: -16, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      angle={-18}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '0.5rem',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#315B85" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
                <Upload className="h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  No certificates yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Upload your first certificate to see category analytics.
                </p>
                <Button size="sm" variant="outline" className="mt-4" onClick={() => setUploadOpen(true)}>
                  Add certificate
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Audit log of your vault actions</CardDescription>
          </CardHeader>
          <CardContent>
            {stats && stats.recentActivity.length > 0 ? (
              <ul className="space-y-3">
                {stats.recentActivity.map((log) => (
                  <li key={log.id} className="flex items-start gap-2.5 text-sm">
                    <Activity className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {log.action.replace('certificate.', 'Certificate ')}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {String(log.metadata?.title ?? 'Credential')} · {formatDate(log.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Activity will appear here as you add, edit, or delete certificates.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recently Added */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recently Added</CardTitle>
            <CardDescription>Your latest uploaded credentials</CardDescription>
          </div>
          <Link to="/vault" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {stats && stats.recentCertificates.length > 0 ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {stats.recentCertificates.map((cert) => (
                <Link
                  key={cert.id}
                  to={`/vault/${cert.id}`}
                  className="flex items-center justify-between gap-4 py-3 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {cert.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {cert.issuer} · Issued {formatDate(cert.issue_date)}
                    </p>
                  </div>
                  <Badge variant="info">{cert.category}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No certificates added yet. Use &ldquo;Upload Certificate&rdquo; to get started.
            </p>
          )}
        </CardContent>
      </Card>

      <CertificateFormModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'indigo' | 'emerald' | 'amber' | 'sky';
}) {
  const accentMap = {
    indigo: 'bg-[#EBF1F8] text-[#172B4D] dark:bg-[#315B85]/20 dark:text-[#C7DAED]',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    sky: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  };

  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accentMap[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
