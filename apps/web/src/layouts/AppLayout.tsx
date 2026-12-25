import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpenCheck,
  Building2,
  Compass,
  FolderLock,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Monitor,
  MessageSquareText,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { getUserRoles } from '@certaloom/services';
import { cn } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { Logo } from '../components/Logo';
import { ThemeToggle, useIsDark } from '../components/ThemeToggle';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { IS_DESKTOP, getDesktopVersion } from '../platform';

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }> };

// Grouped by what the person is doing: keeping their own records, finding new ones,
// running their account. Review tools only appear for reviewers and admins.
const groups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Your records',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/vault', label: 'Vault', icon: FolderLock },
      { to: '/verification', label: 'Verification', icon: ShieldCheck },
      { to: '/showcase', label: 'Public showcase', icon: Globe },
    ],
  },
  {
    label: 'Discover',
    items: [
      { to: '/explore', label: 'Explore certifications', icon: Compass },
      { to: '/organizations', label: 'Issuers', icon: Building2 },
      { to: '/learning', label: 'Learning plan', icon: BookOpenCheck },
      { to: '/assistant', label: 'Assistant', icon: MessageSquareText },
    ],
  },
];

const reviewItems: NavItem[] = [
  { to: '/reviewer', label: 'Review queue', icon: UserCheck },
  { to: '/admin', label: 'Admin', icon: Wrench },
];

const accountItems: NavItem[] = [
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavGroup({ label, items, onNavigate }: { label: string; items: NavItem[]; onNavigate: () => void }) {
  return (
    <div>
      <p className="px-3 pb-1.5 text-xs font-medium text-paper/60">{label}</p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative flex min-h-[40px] items-center gap-3 rounded px-3 text-sm transition-colors duration-150',
                    isActive
                      ? 'bg-paper font-medium text-ink'
                      : 'text-paper/70 hover:bg-paper/10 hover:text-paper'
                  )
                }
              >
                <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const { setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const { data: roles = [] } = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: () => getUserRoles(supabase, user!.id),
    enabled: Boolean(user),
  });
  const canReview = roles.includes('admin') || roles.includes('moderator');

  const { data: desktopVersion } = useQuery({
    queryKey: ['desktop-version'],
    queryFn: getDesktopVersion,
    enabled: IS_DESKTOP,
    staleTime: Infinity,
  });

  // Close the mobile sheet on route change and on Escape.
  useEffect(() => setSidebarOpen(false), [location.pathname]);
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isDark = useIsDark();
  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Account';
  const initials = displayName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const close = () => setSidebarOpen(false);
  // On desktop the logo returns to the welcome screen; on the web it opens the overview.
  const homePath = IS_DESKTOP ? '/welcome' : '/dashboard';
  const homeLabel = IS_DESKTOP ? 'CERTALOOM welcome screen' : 'CERTALOOM overview';

  return (
    <div className="flex min-h-screen bg-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={close} aria-hidden="true" />
      )}

      {/* The sidebar is the one solid black surface: it frames the white workspace like a mount. */}
      <aside
        id="app-sidebar"
        aria-label="Main"
        className={cn(
          'surface-black fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-ink text-paper dark:border-r dark:border-white/15 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link to={homePath} onClick={close} aria-label={homeLabel}>
            <Logo tone="inverse" />
          </Link>
          <button
            className="flex h-10 w-10 items-center justify-center rounded text-paper/70 hover:bg-paper/10 hover:text-paper lg:hidden"
            onClick={() => {
              close();
              menuButtonRef.current?.focus();
            }}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6 pt-3">
          {groups.map((group) => (
            <NavGroup key={group.label} label={group.label} items={group.items} onNavigate={close} />
          ))}
          {canReview && <NavGroup label="Review" items={reviewItems} onNavigate={close} />}
          <NavGroup label="Account" items={accountItems} onNavigate={close} />
        </nav>

        <div className="shrink-0 border-t border-paper/15 p-3">
          {!IS_DESKTOP && (
            <Link
              to="/download"
              onClick={close}
              className="mb-2 flex min-h-[40px] items-center gap-3 rounded px-3 text-sm text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            >
              <Monitor className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
              Get the desktop app
            </Link>
          )}
          <p className="flex items-center gap-2 px-3 pb-3 text-xs text-paper/60">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {IS_DESKTOP && desktopVersion
              ? `CERTALOOM Desktop ${desktopVersion}. Your vault is private.`
              : 'Your vault is private to your account'}
          </p>
          <div className="flex items-center gap-3 px-2 py-1.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper/30 text-xs font-semibold"
              aria-hidden="true"
            >
              {initials || 'C'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{displayName}</p>
              <p className="truncate text-xs text-paper/55">{user?.email}</p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1">
            <button
              onClick={toggleTheme}
              className="flex h-10 items-center justify-center gap-2 rounded text-[13px] text-paper/70 hover:bg-paper/10 hover:text-paper"
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              {isDark ? 'Light theme' : 'Dark theme'}
            </button>
            <button
              onClick={handleSignOut}
              className="flex h-10 items-center justify-center gap-2 rounded text-[13px] text-paper/70 hover:bg-paper/10 hover:text-paper"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <ConnectionBanner />
        {/* Mobile bar only: on desktop the sidebar carries everything. */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-rule bg-paper px-2 lg:hidden">
          <button
            ref={menuButtonRef}
            className="flex h-11 w-11 items-center justify-center rounded text-ink hover:bg-wash"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            aria-controls="app-sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to={homePath} aria-label={homeLabel}>
            <Logo />
          </Link>
          <ThemeToggle className="h-11 w-11" />
        </header>

        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-12 lg:py-10">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
