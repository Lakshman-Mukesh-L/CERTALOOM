import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Monitor, ShieldAlert } from 'lucide-react';
import { formatBytes, formatDate, INSTALLER_URL_TTL_SECONDS } from '@certaloom/shared';
import { requestDesktopDownload } from '@certaloom/services';
import { Button } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';

/**
 * Signed-in only (wrapped in ProtectedRoute). The installer itself sits in a private storage
 * bucket; the desktop-download Edge Function checks the session and returns a link that
 * expires after INSTALLER_URL_TTL_SECONDS. Signing in limits casual access to the file but
 * cannot stop a downloaded installer being shared, so the app requires sign-in as well.
 */
export function DownloadPage() {
  const { user } = useAuth();
  const [preparing, setPreparing] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['desktop-download', 'windows', user?.id],
    queryFn: () => requestDesktopDownload(supabase, 'windows'),
    enabled: Boolean(user),
    staleTime: 0,
    retry: 1,
  });

  const release = data?.status === 'ok' ? data.release : null;

  const startDownload = async () => {
    setDownloadError(null);
    setPreparing(true);
    try {
      // Signed links expire quickly: ask for a fresh one unless this one is only seconds old.
      const ageSeconds = (Date.now() - dataUpdatedAt) / 1000;
      const fresh = ageSeconds > INSTALLER_URL_TTL_SECONDS - 15 ? (await refetch()).data : data;
      if (fresh?.status !== 'ok' || !fresh.release.url) {
        setDownloadError('The installer is not available right now. Try again in a moment.');
        return;
      }
      window.location.assign(fresh.release.url);
    } catch {
      setDownloadError('The download could not be prepared. Check your connection and try again.');
    } finally {
      setPreparing(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CERTALOOM home">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">
                Open your vault
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
        <h1 className="font-serif text-4xl leading-tight tracking-display sm:text-5xl">CERTALOOM Desktop</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          A focused workspace for your credentials, using the same account and the same records as the website.
          Changes you make in one appear in the other.
        </p>

        <section aria-labelledby="windows-heading" className="mt-12 rounded-lg border border-ink p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-rule">
                <Monitor className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="windows-heading" className="text-lg font-semibold">
                  Windows
                </h2>
                <p className="mt-0.5 text-sm text-muted">Windows 10 or 11, 64-bit</p>
              </div>
            </div>

            {release && (
              <Button size="lg" onClick={startDownload} loading={preparing}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download for Windows
              </Button>
            )}
          </div>

          {isLoading && (
            <p role="status" className="mt-6 text-sm text-muted">
              Checking for the latest version…
            </p>
          )}

          {error && (
            <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded border border-[#C42B1C]/30 bg-[#FDECEA] p-4 text-sm text-[#A82417] dark:bg-[#FF7A6B]/10 dark:text-[#FF7A6B]">
              <span>We could not check for a download. Check your connection and try again.</span>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          )}

          {data?.status === 'unavailable' && (
            <p className="mt-6 rounded border border-rule bg-wash p-4 text-sm">
              No Windows version has been published yet. {data.message}
            </p>
          )}

          {release && (
            <>
              <dl className="figures mt-8 grid gap-x-8 gap-y-4 border-t border-rule pt-6 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted">Version</dt>
                  <dd className="mt-0.5 font-medium">{release.version ?? 'Unknown'}</dd>
                </div>
                <div>
                  <dt className="text-muted">Size</dt>
                  <dd className="mt-0.5 font-medium">{formatBytes(release.sizeBytes)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Published</dt>
                  <dd className="mt-0.5 font-medium">{formatDate(release.publishedAt)}</dd>
                </div>
                <div className="sm:col-span-3">
                  <dt className="text-muted">File</dt>
                  <dd className="mt-0.5 break-all">{release.fileName}</dd>
                </div>
                {release.sha256 && (
                  <div className="sm:col-span-3">
                    <dt className="text-muted">SHA-256 checksum</dt>
                    <dd className="mt-0.5 break-all font-mono text-[13px]">{release.sha256}</dd>
                  </div>
                )}
              </dl>
              {downloadError && (
                <p role="alert" className="mt-4 text-sm font-medium text-[#C42B1C] dark:text-[#FF7A6B]">
                  {downloadError}
                </p>
              )}
            </>
          )}
        </section>

        <section className="mt-6 flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-2 leading-relaxed">
            <p className="font-medium">This is a test build and is not code-signed yet.</p>
            <p>
              Windows SmartScreen may warn you before it runs. Continue only if the file came from this page and,
              ideally, its SHA-256 checksum matches the one above. In PowerShell:{' '}
              <code className="font-mono text-[13px]">Get-FileHash .\file-name.exe</code>
            </p>
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="mt-14">
          <h2 id="steps-heading" className="font-serif text-2xl tracking-display">
            After you download
          </h2>
          <ol className="mt-5 space-y-3 text-[15px] leading-relaxed">
            <li>1. Run the installer and follow the steps.</li>
            <li>2. Open CERTALOOM from the Start menu.</li>
            <li>3. Sign in with the same email and password you use here. Your vault is ready straight away.</li>
          </ol>
          <p className="mt-8 text-sm text-muted">
            macOS and Linux versions are not available yet. Read how your data is handled on the{' '}
            <Link to="/privacy" className="text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              privacy and security page
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
