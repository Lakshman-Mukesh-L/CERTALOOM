import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FolderLock,
  Lock,
  Search,
  Sparkles,
} from 'lucide-react';
import { Button } from '@certaloom/ui';
import { useAuth } from '../hooks/useAuth';

const features = [
  {
    icon: FolderLock,
    title: 'Private Certificate Vault',
    description:
      'Store PDF, PNG, and JPG credentials in an isolated per-user bucket protected by Row Level Security.',
  },
  {
    icon: Sparkles,
    title: 'AI Metadata Extraction',
    description:
      'Extract titles, issuers, dates, and credential IDs through a provider-independent AI boundary with your explicit approval.',
  },
  {
    icon: Search,
    title: 'Instant Search & Filters',
    description:
      'Locate any credential in seconds by category, issuer, credential type, verification status, or issue date.',
  },
  {
    icon: Lock,
    title: 'Short-Lived Signed URLs',
    description:
      'Your original files never sit in a public bucket. Downloads use time-limited signed URLs generated on demand.',
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172B4D] text-white dark:bg-[#315B85]">
              <Award className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-[0.06em] text-[#172033] dark:text-white">
              CERTALOOM
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#315B85]/25 bg-[#EBF1F8] px-3 py-1 text-xs font-medium text-[#172B4D] dark:border-[#6C91B5]/30 dark:bg-[#315B85]/15 dark:text-[#C7DAED]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Credentials. Connected.
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Your credentials, organized and strictly yours.
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
              CERTALOOM is a secure vault for your certifications, licenses, badges, and course
              completions. Upload documents once, keep metadata structured, and access original
              files anytime from web or desktop.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={user ? '/dashboard' : '/register'}>
                <Button size="lg">
                  {user ? 'Go to Dashboard' : 'Create free account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {!user && (
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign in to vault
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for privacy and long-term growth
              </h2>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Every layer is designed around clean boundaries, strict access policies, and a
                shared service architecture ready for desktop and future AI workflows.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#EBF1F8] text-[#172B4D] dark:bg-[#315B85]/20 dark:text-[#C7DAED]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <span>CERTALOOM — Credentials. Connected.</span>
          <span>Powered by Supabase Auth, PostgreSQL RLS & Private Storage</span>
        </div>
      </footer>
    </div>
  );
}
