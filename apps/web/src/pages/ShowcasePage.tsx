import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, ExternalLink, EyeOff, Globe } from 'lucide-react';
import { CREDENTIAL_VERIFICATION_LABELS, formatDate } from '@certaloom/shared';
import {
  getCertificates,
  getMyShowcaseEntries,
  getPublicShowcaseBySlug,
  publishToShowcase,
  removeFromShowcase,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { statusBadgeVariant } from './VerificationPage';

export function ShowcaseManagerPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const { data: entries = [] } = useQuery({
    queryKey: ['my-showcase', user?.id],
    queryFn: () => getMyShowcaseEntries(supabase),
    enabled: Boolean(user),
  });

  const { data: vaultCerts = [] } = useQuery({
    queryKey: ['certificates', user?.id],
    queryFn: () => getCertificates(supabase),
    enabled: Boolean(user),
  });

  const showcaseMap = new Map(entries.map((e) => [e.certificate_id, e]));

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['my-showcase'] });
  };

  const handlePublish = async (certId: string) => {
    if (!user) return;
    const cert = vaultCerts.find((c) => c.id === certId);
    if (!cert) return;
    try {
      await publishToShowcase(supabase, user.id, {
        certificate_id: cert.id,
        credential_title: cert.title,
        issuer_name: cert.issuer,
        issue_date: cert.issue_date,
        verification_status: cert.verification_status === 'verified' ? 'verified' : 'not_submitted',
        issuer_verification_url: cert.credential_url,
      });
      setNotice(`"${cert.title}" added to your public showcase. Uploaded evidence remains strictly private.`);
      refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to publish.');
    }
  };

  const handleRemove = async (certId: string, title: string) => {
    await removeFromShowcase(supabase, certId);
    setNotice(`"${title}" removed from public showcase. Your private Vault record is untouched.`);
    refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Globe className="h-6 w-6 text-[#315B85]" />
          Credential Showcase
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Selectively publish credential summaries. Uploaded files, evidence, and internal reviewer notes are never exposed publicly.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Manage Vault Visibility</CardTitle>
          <CardDescription>Removing a credential here never deletes your private Vault record.</CardDescription>
        </CardHeader>
        <CardContent>
          {vaultCerts.length === 0 ? (
            <p className="text-sm text-slate-500">Upload a certificate in your Vault first.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {vaultCerts.map((cert) => {
                const entry = showcaseMap.get(cert.id);
                return (
                  <div key={cert.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{cert.title}</p>
                      <p className="text-xs text-slate-500">{cert.issuer}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {entry ? (
                        <>
                          <Link
                            to={`/showcase/${entry.public_slug}`}
                            className="text-xs font-medium text-[#315B85] hover:underline"
                          >
                            Public link
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemove(cert.id, cert.title)}
                          >
                            <EyeOff className="h-3.5 w-3.5" /> Remove
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => handlePublish(cert.id)}>
                          Showcase Publicly
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function PublicShowcaseViewPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: entry, isLoading } = useQuery({
    queryKey: ['public-showcase', slug],
    queryFn: () => getPublicShowcaseBySlug(supabase, slug!),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--brand-surface)] text-sm text-slate-500">
        Loading credential...
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--brand-surface)] px-4 text-center">
        <p className="text-lg font-semibold text-slate-900 dark:text-white">
          Credential not publicly available
        </p>
        <p className="mt-1 text-sm text-slate-500">
          This link may have been removed or set back to private by its owner.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--brand-surface)] px-4 py-12 dark:bg-[#0B1220]">
      <div className="mb-6 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172B4D] text-white">
          <Award className="h-4 w-4" />
        </div>
        <span className="text-base font-bold tracking-[0.06em] text-[#172033] dark:text-white">
          CERTALOOM
        </span>
      </div>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <Badge variant={statusBadgeVariant(entry.verification_status)}>
            {entry.verification_status === 'verified' && <CheckCircle2 className="mr-1 h-3 w-3" />}
            {CREDENTIAL_VERIFICATION_LABELS[entry.verification_status]}
          </Badge>
          <CardTitle className="mt-2 text-2xl">{entry.credential_title}</CardTitle>
          <p className="text-sm text-slate-500">{entry.issuer_name}</p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
            <span className="text-slate-500">Issued</span>
            <span className="font-medium">{formatDate(entry.issue_date)}</span>
          </div>
          {entry.verified_at && (
            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-slate-500">Verified on</span>
              <span className="font-medium">{formatDate(entry.verified_at)}</span>
            </div>
          )}
          {entry.issuer_verification_url && (
            <a
              href={entry.issuer_verification_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 pt-2 text-[#315B85] hover:underline dark:text-[#8FAFD0]"
            >
              Verify on issuer website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
