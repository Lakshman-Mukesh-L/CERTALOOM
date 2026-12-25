import type { AppTarget } from '@certaloom/shared';

/**
 * Which top-level experiences each build includes.
 * Web: the public website plus the authenticated app.
 * Desktop: the authenticated app only. It never shows the marketing page, never offers the
 * installer, and never handles auth email links (those always open the website).
 */
export interface RouteAvailability {
  marketingLanding: boolean;
  desktopDownload: boolean;
  passwordResetLink: boolean;
  privacy: boolean;
  publicShowcase: boolean;
  /** Phase 03.2: the personalised welcome screen shown after sign-in (desktop only). */
  welcome: boolean;
  /** Where signed-in users land when no other page was requested. */
  signedInHome: '/welcome' | '/dashboard';
  /** HashRouter on desktop: works on every platform's custom protocol without server rewrites. */
  router: 'browser' | 'hash';
}

export function routeAvailability(target: AppTarget): RouteAvailability {
  if (target === 'desktop') {
    return {
      marketingLanding: false,
      desktopDownload: false,
      passwordResetLink: false,
      privacy: true,
      publicShowcase: true,
      welcome: true,
      signedInHome: '/welcome',
      router: 'hash',
    };
  }
  return {
    marketingLanding: true,
    desktopDownload: true,
    passwordResetLink: true,
    privacy: true,
    publicShowcase: true,
    welcome: false,
    signedInHome: '/dashboard',
    router: 'browser',
  };
}
