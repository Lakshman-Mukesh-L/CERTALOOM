import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, ChevronDown, LogOut, Plus, RefreshCw, Settings, User, X } from 'lucide-react';
import {
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_GROUP_LABELS,
  BIO_FALLBACK,
  CAREER_FALLBACK,
  CREDENTIAL_TYPE_LABELS,
  WELCOME_MESSAGES,
  achievementGroupOf,
  displayName,
  formatDate,
  initialsFor,
  listMissingFields,
  nextWelcomeMessageIndex,
  profileCompletion,
  safeAvatarUrl,
  welcomeGreeting,
  type CredentialType,
  type Profile,
} from '@certaloom/shared';
import { getDashboardStats, type RecentAchievement } from '@certaloom/services';
import { Badge, Button, cn } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useAchievementSummary, useWelcomeProfile } from '../hooks/useWelcome';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { CertificateFormModal } from '../components/CertificateFormModal';

const MESSAGE_KEY = 'certaloom-welcome-message';

/** One message per launch, never the same as last time. Stores only an index. */
function useWelcomeMessage(): string {
  const [message] = useState(() => {
    let last: number | null = null;
    try {
      const raw = localStorage.getItem(MESSAGE_KEY);
      last = raw === null ? null : Number.parseInt(raw, 10);
    } catch {
      /* storage unavailable: still pick one */
    }
    const index = nextWelcomeMessageIndex(Number.isNaN(last) ? null : last);
    try {
      localStorage.setItem(MESSAGE_KEY, String(index));
    } catch {
      /* ignore */
    }
    return WELCOME_MESSAGES[index]!;
  });
  return message;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * The desktop start screen after sign-in: who you are, what you have earned, and the way in.
 * Deliberately small: identity, three numbers, a few recent records, one main action.
 */
export function WelcomePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profileQuery = useWelcomeProfile();
  const summaryQuery = useAchievementSummary();
  const message = useWelcomeMessage();
  const [leaving, setLeaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);

  const profile = profileQuery.data ?? null;
  const completion = profileCompletion(profile);
  const summary = summaryQuery.data;
  const isFirstTime = summary !== undefined && summary.total === 0;

  // Start loading the workspace's overview before it is needed.
  const warmWorkspace = () => {
    if (!user) return;
    void queryClient.prefetchQuery({
      queryKey: ['dashboard-stats', user.id],
      queryFn: () => getDashboardStats(supabase),
      staleTime: 30_000,
    });
  };

  const enterHall = () => {
    warmWorkspace();
    if (prefersReducedMotion()) {
      navigate('/dashboard');
      return;
    }
    setLeaving(true);
    window.setTimeout(() => navigate('/dashboard'), 160);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div
      className={cn(
        'flex min-h-screen flex-col bg-paper transition-opacity duration-150 ease-out',
        leaving && 'opacity-0'
      )}
    >
      <a
        href="#welcome-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      <header className="border-b border-rule">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 lg:px-10">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="flex h-10 w-10 items-center justify-center rounded text-ink/75 hover:bg-wash hover:text-ink"
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <AccountMenu profile={profile} email={user?.email ?? null} onSignOut={handleSignOut} />
          </div>
        </div>
      </header>

      <ConnectionBanner />

      <main id="welcome-main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-10 lg:px-10 lg:pt-14">
        {/* Identity */}
        <section aria-labelledby="welcome-heading" className="flex flex-wrap items-start gap-6">
          <Avatar profile={profile} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 id="welcome-heading" className="font-serif text-[2.5rem] leading-[1.1] tracking-display">
              {welcomeGreeting(profile)}
            </h1>
            <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-ink/80">{message}</p>
            <IdentityDetails profile={profile} loading={profileQuery.isLoading && !profile} />
            {profileQuery.isError && !profile && (
              <p className="mt-3 text-sm text-muted" role="status">
                Your profile could not be refreshed.{' '}
                <button className="underline underline-offset-4 hover:text-ink" onClick={() => void profileQuery.refetch()}>
                  Try again
                </button>
              </p>
            )}
          </div>
        </section>

        {/* The way in */}
        <section aria-labelledby="hall-heading" className="frame-double mt-12 grid rounded-[2px] lg:grid-cols-[1.35fr_1fr]">
          <div className="px-8 py-10 sm:px-10">
            <h2 id="hall-heading" className="text-balance font-serif text-[2rem] leading-tight tracking-display">
              Your achievements deserve a place.
            </h2>
            <p className="mt-3 max-w-md leading-relaxed text-muted">
              Every skill you&apos;ve earned. Every milestone you&apos;ve reached. All connected in one place.
            </p>
            <Button
              size="lg"
              className="mt-8 active:scale-[0.98]"
              onClick={enterHall}
              onMouseEnter={warmWorkspace}
              onFocus={warmWorkspace}
              disabled={leaving}
            >
              Reach Your Hall of Achievement
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <AchievementFigures summaryQuery={summaryQuery} />
        </section>

        {summaryQuery.isError && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C42B1C]/30 bg-[#FDECEA] p-4 text-sm text-[#A82417] dark:bg-[#FF7A6B]/10 dark:text-[#FF7A6B]"
          >
            <span>Your achievements could not be refreshed. Check your connection and try again.</span>
            <Button size="sm" variant="outline" onClick={() => void summaryQuery.refetch()} loading={summaryQuery.isFetching}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {/* Profile completion: only while something is missing. */}
        {profile && !completion.complete && !promptDismissed && (
          <aside
            aria-label="Complete your profile"
            className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-rule py-4"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div
                className="figures w-12 shrink-0 text-sm font-medium"
                aria-label={`Profile ${completion.percent}% complete`}
              >
                {completion.percent}%
              </div>
              <p className="text-sm">
                Complete your profile to make your achievement space yours.{' '}
                <span className="text-muted">Add your {listMissingFields(completion.missing)}.</span>
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/profile"
                className="inline-flex h-9 items-center rounded px-3 text-[13px] font-medium underline-offset-4 hover:bg-wash hover:underline"
              >
                Complete profile
              </Link>
              <button
                onClick={() => setPromptDismissed(true)}
                aria-label="Hide for now"
                title="Hide for now"
                className="flex h-9 w-9 items-center justify-center rounded text-muted hover:bg-wash hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        )}

        {/* Recent achievements, or the first step */}
        <section aria-labelledby="recent-heading" className="mt-12">
          {isFirstTime ? (
            <div className="rounded-lg border border-dashed border-ink/30 px-8 py-12 text-center">
              <h2 id="recent-heading" className="font-serif text-2xl tracking-display">
                Your hall is ready for its first achievement.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-muted">
                Add a certificate, badge or licence you already have. It is saved as a private record only you can see.
              </p>
              <Button className="mt-6" variant="outline" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add your first credential
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 id="recent-heading" className="text-lg font-semibold">
                  Recently added
                </h2>
                {summary && summary.total > 0 && (
                  <Link to="/vault" className="text-sm font-medium underline-offset-4 hover:underline">
                    View all {summary.total} in the Vault
                  </Link>
                )}
              </div>
              <RecentList summaryQuery={summaryQuery} />
            </>
          )}
        </section>
      </main>

      <CertificateFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={() => {
          setAddOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['certificates'] });
          void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

function Avatar({ profile, size }: { profile: Profile | null; size: 'sm' | 'lg' }) {
  const url = safeAvatarUrl(profile?.avatar_url);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  const initials = initialsFor(profile);
  const box = size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-8 w-8 text-[12px]';

  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        onError={() => setFailed(true)}
        className={cn('shrink-0 rounded-full border border-rule object-cover', box)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 select-none items-center justify-center rounded-full bg-ink font-serif text-paper',
        box
      )}
    >
      {initials || <User className={size === 'lg' ? 'h-8 w-8' : 'h-4 w-4'} />}
    </span>
  );
}

function IdentityDetails({ profile, loading }: { profile: Profile | null; loading: boolean }) {
  if (loading) {
    return (
      <div className="mt-4 space-y-2" aria-hidden="true">
        <div className="h-4 w-56 animate-pulse rounded bg-wash" />
        <div className="h-4 w-80 animate-pulse rounded bg-wash" />
      </div>
    );
  }
  const name = displayName(profile);
  const username = profile?.username?.trim();
  const career = profile?.career_interest?.trim();
  const bio = profile?.bio?.trim();

  return (
    <dl className="mt-5 grid max-w-2xl gap-x-8 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
      {(name || username) && (
        <>
          <dt className="text-muted">Profile</dt>
          <dd>
            {name && <span className="font-medium">{name}</span>}
            {username && <span className={cn('text-muted', name && 'ml-2')}>@{username}</span>}
          </dd>
        </>
      )}
      <dt className="text-muted">Career</dt>
      <dd className={career ? '' : 'text-muted'}>
        {career || (
          <Link to="/profile" className="underline-offset-4 hover:text-ink hover:underline">
            {CAREER_FALLBACK}
          </Link>
        )}
      </dd>
      <dt className="text-muted">About</dt>
      <dd className={cn('leading-relaxed', !bio && 'text-muted')}>
        {bio || (
          <Link to="/profile" className="underline-offset-4 hover:text-ink hover:underline">
            {BIO_FALLBACK}
          </Link>
        )}
      </dd>
    </dl>
  );
}

type SummaryQuery = ReturnType<typeof useAchievementSummary>;

function AchievementFigures({ summaryQuery }: { summaryQuery: SummaryQuery }) {
  const { data, isLoading, isError } = summaryQuery;
  return (
    <dl
      aria-label="Your achievements"
      aria-busy={isLoading || undefined}
      className="grid grid-cols-3 border-t border-rule lg:grid-cols-1 lg:border-l lg:border-t-0"
    >
      {ACHIEVEMENT_GROUPS.map((group, i) => {
        const value = data?.counts[group];
        const label = value === 1 ? ACHIEVEMENT_GROUP_LABELS[group].one : ACHIEVEMENT_GROUP_LABELS[group].many;
        return (
          <div
            key={group}
            className={cn(
              'flex flex-col-reverse justify-center gap-1.5 px-6 py-6 lg:flex-row-reverse lg:items-baseline lg:justify-end lg:gap-4 lg:px-10',
              i > 0 && 'border-l border-rule lg:border-l-0 lg:border-t'
            )}
          >
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="figures font-serif text-[2.5rem] leading-none">
              {isLoading ? (
                <span className="inline-block h-9 w-12 animate-pulse rounded bg-wash" aria-hidden="true" />
              ) : isError && value === undefined ? (
                <span aria-label="Not available">—</span>
              ) : (
                value
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function RecentList({ summaryQuery }: { summaryQuery: SummaryQuery }) {
  const { data, isLoading, isError } = summaryQuery;

  if (isLoading) {
    return (
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="h-[132px] animate-pulse rounded-lg bg-wash" />
        ))}
      </ul>
    );
  }
  if (isError && !data) {
    return <p className="text-sm text-muted">Recent achievements are not available right now.</p>;
  }
  if (!data || data.recent.length === 0) return null;

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {data.recent.map((item) => (
        <li key={item.id}>
          <RecentCard item={item} />
        </li>
      ))}
    </ul>
  );
}

function RecentCard({ item }: { item: RecentAchievement }) {
  const group = achievementGroupOf(item.credential_type);
  const typeLabel = CREDENTIAL_TYPE_LABELS[item.credential_type as CredentialType] ?? ACHIEVEMENT_GROUP_LABELS[group].one;
  return (
    <Link
      to={`/vault/${item.id}`}
      className="group flex h-full flex-col rounded-lg border border-rule p-4 transition-colors hover:border-ink focus-visible:border-ink"
    >
      <div className="flex h-6 items-center justify-between gap-2">
        <span className="text-xs text-muted">{typeLabel}</span>
        {item.verification_status === 'verified' && (
          <Badge variant="success" className="px-2">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified
          </Badge>
        )}
      </div>
      <p className="mt-3 line-clamp-2 font-medium leading-snug">{item.title}</p>
      <p className="mt-1 truncate text-sm text-muted">{item.issuer}</p>
      <p className="figures mt-auto pt-3 text-xs text-muted">
        {item.issue_date ? `Issued ${formatDate(item.issue_date)}` : `Added ${formatDate(item.created_at)}`}
        {item.category ? ` · ${item.category}` : ''}
      </p>
    </Link>
  );
}

function AccountMenu({
  profile,
  email,
  onSignOut,
}: {
  profile: Profile | null;
  email: string | null;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const name = displayName(profile);

  return (
    <div ref={wrapper} className="relative ml-1">
      <button
        ref={button}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account"
        className="flex h-10 items-center gap-1.5 rounded pl-1 pr-2 hover:bg-wash"
      >
        <Avatar profile={profile} size="sm" />
        <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-12 z-40 w-64 rounded-lg border border-rule bg-paper p-1.5 shadow-lift"
        >
          <div className="border-b border-rule px-3 pb-3 pt-2">
            <p className="truncate text-sm font-medium">{name ?? 'Your account'}</p>
            {email && <p className="truncate text-xs text-muted">{email}</p>}
          </div>
          <ul className="pt-1.5 text-sm">
            <li>
              <Link to="/profile" className="flex h-9 items-center gap-2.5 rounded px-3 hover:bg-wash">
                <User className="h-4 w-4 text-muted" aria-hidden="true" />
                Edit profile
              </Link>
            </li>
            <li>
              <Link to="/settings" className="flex h-9 items-center gap-2.5 rounded px-3 hover:bg-wash">
                <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                Settings
              </Link>
            </li>
            <li>
              <button onClick={onSignOut} className="flex h-9 w-full items-center gap-2.5 rounded px-3 text-left hover:bg-wash">
                <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                Sign out
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
