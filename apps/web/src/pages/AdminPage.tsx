import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { slugify } from '@certaloom/shared';
import {
  createOrganization,
  getOrganizations,
  getSubmissions,
  getUserRoles,
  reviewSubmission,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [orgName, setOrgName] = useState('');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: () => getUserRoles(supabase, user!.id),
    enabled: Boolean(user),
  });

  const isPrivileged = roles.includes('admin') || roles.includes('moderator');

  const { data: submissions = [] } = useQuery({
    queryKey: ['admin-submissions'],
    queryFn: () => getSubmissions(supabase),
    enabled: isPrivileged,
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['admin-organizations'],
    queryFn: () => getOrganizations(supabase, undefined, true),
    enabled: isPrivileged,
  });

  if (rolesLoading) {
    return <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Checking permissions...</div>;
  }

  if (!isPrivileged) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <ShieldAlert className="h-10 w-10 text-amber-500" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
            Moderator or Administrator Access Required
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Access is enforced by PostgreSQL Row Level Security via the server-trusted `user_roles` table.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !orgName.trim()) return;
    setMessage(null);
    try {
      await createOrganization(supabase, user.id, {
        name: orgName.trim(),
        slug: slugify(orgName),
        website_url: orgWebsite.trim() || null,
        status: 'active',
      });
      setOrgName('');
      setOrgWebsite('');
      setMessage('Organization created and audited.');
      void queryClient.invalidateQueries({ queryKey: ['admin-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to create organization.');
    }
  };

  const handleReview = async (id: string, decision: 'approved' | 'rejected') => {
    if (!user) return;
    await reviewSubmission(supabase, user.id, id, decision);
    void queryClient.invalidateQueries({ queryKey: ['admin-submissions'] });
    setMessage(`Submission marked as ${decision}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">
          Admin
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage official organizations, review community submissions, and maintain verified listings.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Add Organization ({organizations.length} total)</CardTitle>
          <CardDescription>Normalized uniqueness prevents duplicate issuer records.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateOrg} className="grid gap-3 sm:grid-cols-3 items-end">
            <Input
              label="Organization name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Linux Foundation"
              required
            />
            <Input
              label="Official website"
              type="url"
              value={orgWebsite}
              onChange={(e) => setOrgWebsite(e.target.value)}
              placeholder="https://..."
            />
            <Button type="submit">Create organization</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submission Review Queue ({submissions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No submissions waiting for review.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {submissions.map((sub) => (
                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{sub.certification_title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sub.organization_name} ·{' '}
                      <a href={sub.official_url} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                        Source link
                      </a>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={sub.review_status === 'approved' ? 'success' : sub.review_status === 'rejected' ? 'danger' : 'warning'}>
                      {sub.review_status}
                    </Badge>
                    {sub.review_status === 'pending' && (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => handleReview(sub.id, 'approved')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleReview(sub.id, 'rejected')}>
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
