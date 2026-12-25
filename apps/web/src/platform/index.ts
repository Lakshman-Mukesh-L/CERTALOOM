import type { AuthStorageAdapter } from '@certaloom/services';
import type { AppTarget } from '@certaloom/shared';
import { isSafeToOpenExternally } from '@certaloom/shared';

/**
 * Platform boundary. Everything that differs between the browser and the desktop app goes
 * through this module, so pages and services stay identical across both.
 *
 * VITE_APP_TARGET is replaced at build time, so the desktop-only branches (and the Tauri
 * bridge) are dropped from the public website bundle.
 */
export const APP_TARGET: AppTarget = import.meta.env.VITE_APP_TARGET === 'desktop' ? 'desktop' : 'web';
export const IS_DESKTOP = APP_TARGET === 'desktop';

/** The public website. Email confirmation and password reset links always land here. */
export const PUBLIC_SITE_URL = (
  (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || 'https://certaloom.vercel.app'
).replace(/\/+$/, '');

/** Where auth emails send people back to. The desktop app cannot receive these links itself. */
export function authRedirectUrl(path: string): string {
  const base = IS_DESKTOP ? PUBLIC_SITE_URL : window.location.origin;
  return `${base}${path}`;
}

/**
 * Opens an https or mailto link outside the app: the system browser on desktop,
 * a new tab on the web. Anything else is refused.
 */
export async function openExternal(url: string): Promise<boolean> {
  if (!isSafeToOpenExternally(url)) return false;
  if (IS_DESKTOP) {
    const { openUrlInSystemBrowser } = await import('./desktop');
    await openUrlInSystemBrowser(url);
    return true;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * Session store for the Supabase client. The web keeps the browser default (localStorage).
 * The desktop app stores the session in the operating system's credential store
 * (Windows Credential Manager, macOS Keychain, Secret Service on Linux) via lib.rs.
 *
 * If the credential store is unavailable (for example Linux without a keyring daemon), the
 * session is kept in memory for this run only: sign-in still works, it just is not remembered.
 * Nothing falls back to a plain file or localStorage.
 */
export function createAuthStorage(): AuthStorageAdapter | undefined {
  if (!IS_DESKTOP) return undefined;
  const memory = new Map<string, string>();
  let keychainUsable = true;

  return {
    async getItem(key) {
      if (keychainUsable) {
        try {
          const { secureGet } = await import('./desktop');
          return await secureGet(key);
        } catch {
          keychainUsable = false;
        }
      }
      return memory.get(key) ?? null;
    },
    async setItem(key, value) {
      memory.set(key, value);
      if (!keychainUsable) return;
      try {
        const { secureSet } = await import('./desktop');
        await secureSet(key, value);
      } catch {
        keychainUsable = false;
      }
    },
    async removeItem(key) {
      memory.delete(key);
      if (!keychainUsable) return;
      try {
        const { secureRemove } = await import('./desktop');
        await secureRemove(key);
      } catch {
        keychainUsable = false;
      }
    },
  };
}

/** The desktop app's version, from the Tauri bundle. Null on the web. */
export async function getDesktopVersion(): Promise<string | null> {
  if (!IS_DESKTOP) return null;
  const { appVersion } = await import('./desktop');
  return appVersion();
}
