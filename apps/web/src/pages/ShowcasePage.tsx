import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, EyeOff } from 'lucide-react';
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
import { Logo } from '../components/Logo';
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
        <h1 className="page-title">
          Public showcase
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Selectively publish credential summaries. Uploaded files, evidence, and internal reviewer notes are never exposed publicly.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Manage vault visibility</CardTitle>
          <CardDescription>Removing a credential here never deletes your private Vault record.</CardDescription>
        </CardHeader>
        <CardContent>
          {vaultCerts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Upload a certificate in your Vault first.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {vaultCerts.map((cert) => {
                const entry = showcaseMap.get(cert.id);
                return (
                  <div key={cert.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{cert.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{cert.issuer}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {entry ? (
                        <>
                          <Link
                            to={`/showcase/${entry.public_slug}`}
                            className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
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
                          Showcase publicly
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
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-slate-500 dark:text-slate-400">
        Loading credential...
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
        <Link to="/" className="mb-10" aria-label="CERTALOOM home">
          <Logo />
        </Link>
        <h1 className="font-serif text-3xl tracking-display">This credential is not public</h1>
        <p className="mt-3 max-w-sm text-muted">
          The owner may have removed the link or made the record private again. Ask them for a new link.
        </p>
      </div>
    );
  }

  const verified = entry.verification_status === 'verified';

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-6 sm:px-6">
        <Link to="/" aria-label="CERTALOOM home">
          <Logo />
        </Link>
        <span className="text-sm text-muted">Shared credential</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-6">
        <article className="frame-double w-full max-w-2xl rounded-[2px] px-6 py-10 text-center sm:px-14 sm:py-14">
          <Badge variant={statusBadgeVariant(entry.verification_status)} className="mx-auto">
            {verified && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {CREDENTIAL_VERIFICATION_LABELS[entry.verification_status]}
          </Badge>
          <p className="mt-8 text-sm text-muted">This certifies a credential issued by</p>
          <p className="mt-1 text-lg font-medium">{entry.issuer_name}</p>
          <h1 className="mx-auto mt-6 max-w-xl font-serif text-[2rem] leading-tight tracking-display sm:text-[2.5rem]">
            {entry.credential_title}
          </h1>

          <dl className="figures mx-auto mt-10 grid max-w-md grid-cols-2 gap-6 border-t border-rule pt-6 text-sm">
            <div>
              <dt className="text-muted">Issued</dt>
              <dd className="mt-1 font-medium">{formatDate(entry.issue_date)}</dd>
            </div>
            <div>
              <dt className="text-muted">Verified on</dt>
              <dd className="mt-1 font-medium">{entry.verified_at ? formatDate(entry.verified_at) : 'Not yet verified'}</dd>
            </div>
          </dl>

          {entry.issuer_verification_url && (
            <a
              href={entry.issuer_verification_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-10 inline-flex h-11 items-center gap-2 rounded border border-ink px-5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
            >
              Check with the issuer
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </article>
      </main>

      <footer className="px-4 pb-8 text-center text-sm text-muted">
        Kept in{' '}
        <Link to="/" className="underline decoration-ink/30 underline-offset-4 hover:text-ink">
          CERTALOOM
        </Link>
        , a private credential vault.
      </footer>
    </div>
  );
}
