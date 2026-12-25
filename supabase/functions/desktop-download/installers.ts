// GENERATED COPY of packages/shared/src/phase031.ts. Do not edit here: edit the source and run
// `npm run sync:edge`. tests/unit/phase031.test.ts fails if the two drift apart.
/**
 * Phase 03.1: desktop-first transformation.
 * Pure, platform-independent helpers shared by the web app, the desktop app,
 * the desktop-download Edge Function and the tests.
 */

/** Where the app is running. Set at build time with VITE_APP_TARGET. */
export type AppTarget = 'web' | 'desktop';

/** Platforms an installer can be published for. Only `windows` is built in Phase 03.1. */
export const INSTALLER_PLATFORMS = ['windows', 'macos', 'linux'] as const;
export type InstallerPlatform = (typeof INSTALLER_PLATFORMS)[number];

/** File extensions accepted as installers, per platform. */
export const INSTALLER_EXTENSIONS: Record<InstallerPlatform, readonly string[]> = {
  windows: ['.msi', '.exe'],
  macos: ['.dmg'],
  linux: ['.AppImage', '.deb'],
};

/** Lifetime of a signed installer download link, in seconds. Kept short on purpose. */
export const INSTALLER_URL_TTL_SECONDS = 60;

/** Storage keys the desktop keychain may hold. Anything else is refused (see lib.rs). */
export const DESKTOP_SECURE_KEY_PATTERN = /^sb-[a-z0-9]+-auth-token(-code-verifier)?$/;

export interface InstallerObject {
  /** Object name inside the platform folder, e.g. `CERTALOOM_1.0.1_x64-setup.exe`. */
  name: string;
  /** ISO timestamp from storage. */
  created_at?: string | null;
  /** Size in bytes, when storage reports it. */
  size?: number | null;
}

export interface InstallerRelease {
  platform: InstallerPlatform;
  fileName: string;
  version: string | null;
  sizeBytes: number | null;
  publishedAt: string | null;
  /** Hex SHA-256 from the `<file>.sha256` sidecar, when published. */
  sha256: string | null;
  /** Short-lived signed URL. Only present in a download response. */
  url?: string;
  expiresInSeconds?: number;
}

export type DesktopDownloadResponse =
  | { status: 'ok'; release: InstallerRelease }
  | { status: 'unavailable'; platform: InstallerPlatform; message: string };

/**
 * Only same-site, absolute paths are allowed as a post-sign-in destination.
 * Blocks protocol-relative (`//evil.com`), backslash tricks and absolute URLs (open redirect).
 */
export function sanitizeReturnPath(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string') return fallback;
  const path = value.trim();
  if (!path.startsWith('/')) return fallback;
  if (path.startsWith('//') || path.startsWith('/\\') || path.includes('\\')) return fallback;
  if (/^\/+[a-z][a-z0-9+.-]*:/i.test(path)) return fallback;
  if (/[\u0000-\u001f]/.test(path)) return fallback;
  return path;
}

/**
 * True for links that must leave the app: http(s) and mailto URLs on another origin.
 * In the desktop app these open in the system browser instead of the app window.
 */
export function isExternalUrl(href: string, appOrigin: string): boolean {
  let url: URL;
  try {
    url = new URL(href, appOrigin);
  } catch {
    return false;
  }
  if (url.protocol === 'mailto:') return true;
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  return url.origin !== new URL(appOrigin).origin;
}

/** Only https links (and mailto) may be handed to the operating system. */
export function isSafeToOpenExternally(href: string): boolean {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/** Reads `1.2.3` from names like `CERTALOOM_1.2.3_x64-setup.exe` or `CERTALOOM_1.2.3_x64_en-US.msi`. */
export function parseInstallerVersion(fileName: string): string | null {
  const match = fileName.match(/_(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)_/);
  return match ? match[1] : null;
}

function compareVersions(a: string, b: string): number {
  const [coreA, preA] = a.split('-', 2);
  const [coreB, preB] = b.split('-', 2);
  const pa = coreA.split('.').map(Number);
  const pb = coreB.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  if (preA && !preB) return -1;
  if (!preA && preB) return 1;
  return (preA ?? '').localeCompare(preB ?? '');
}

/**
 * Picks the newest installer for a platform from a storage listing.
 * Prefers the highest version; falls back to the newest upload. Ignores sidecars and folders.
 * For Windows, prefers the NSIS `-setup.exe` over the `.msi` when both share a version.
 */
export function pickLatestInstaller(
  objects: InstallerObject[],
  platform: InstallerPlatform
): InstallerObject | null {
  const extensions = INSTALLER_EXTENSIONS[platform];
  const candidates = objects.filter(
    (o) => o.name && !o.name.endsWith('.sha256') && extensions.some((ext) => o.name.endsWith(ext))
  );
  if (candidates.length === 0) return null;

  const rank = (o: InstallerObject) => (o.name.endsWith('-setup.exe') ? 1 : 0);
  return [...candidates].sort((a, b) => {
    const va = parseInstallerVersion(a.name);
    const vb = parseInstallerVersion(b.name);
    if (va && vb && va !== vb) return compareVersions(vb, va);
    if (va && !vb) return -1;
    if (!va && vb) return 1;
    if (rank(a) !== rank(b)) return rank(b) - rank(a);
    return String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''));
  })[0];
}
