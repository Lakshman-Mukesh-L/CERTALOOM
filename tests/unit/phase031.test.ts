import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import {
  DESKTOP_SECURE_KEY_PATTERN,
  INSTALLER_URL_TTL_SECONDS,
  isExternalUrl,
  isSafeToOpenExternally,
  parseInstallerVersion,
  pickLatestInstaller,
  sanitizeReturnPath,
} from '@certaloom/shared';
import { routeAvailability } from '../../apps/web/src/routing';

const root = path.resolve(__dirname, '../..');
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');

describe('Phase 03.1: safe redirects after sign-in', () => {
  it('keeps same-site paths', () => {
    expect(sanitizeReturnPath('/download')).toBe('/download');
    expect(sanitizeReturnPath('/vault/abc?tab=files')).toBe('/vault/abc?tab=files');
  });

  it('rejects anything that could leave the site', () => {
    for (const bad of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/%5C%5Cevil',
      'javascript:alert(1)',
      '/javascript:alert(1)',
      'download',
      '',
      undefined,
      null,
      42,
      '/ok\nSet-Cookie: x',
    ]) {
      const result = sanitizeReturnPath(bad);
      expect(result.startsWith('//')).toBe(false);
      expect(result).not.toMatch(/^https?:/);
      if (bad !== '/%5C%5Cevil') expect(result).toBe('/dashboard');
    }
  });
});

describe('Phase 03.1: external links in the desktop app', () => {
  const appOrigin = 'http://tauri.localhost';

  it('treats other origins as external and the app itself as internal', () => {
    expect(isExternalUrl('https://certaloom.vercel.app/privacy', appOrigin)).toBe(true);
    expect(isExternalUrl('mailto:help@example.com', appOrigin)).toBe(true);
    expect(isExternalUrl('/vault', appOrigin)).toBe(false);
    expect(isExternalUrl('#/dashboard', appOrigin)).toBe(false);
    expect(isExternalUrl('http://tauri.localhost/#/vault', appOrigin)).toBe(false);
    expect(isExternalUrl('javascript:alert(1)', appOrigin)).toBe(false);
  });

  it('only hands https and mailto links to the operating system', () => {
    expect(isSafeToOpenExternally('https://example.com')).toBe(true);
    expect(isSafeToOpenExternally('mailto:a@b.co')).toBe(true);
    expect(isSafeToOpenExternally('http://example.com')).toBe(false);
    expect(isSafeToOpenExternally('file:///C:/Windows/System32/cmd.exe')).toBe(false);
    expect(isSafeToOpenExternally('javascript:alert(1)')).toBe(false);
    expect(isSafeToOpenExternally('not a url')).toBe(false);
  });
});

describe('Phase 03.1: installer selection', () => {
  it('reads versions from Tauri bundle names', () => {
    expect(parseInstallerVersion('CERTALOOM_1.0.0_x64-setup.exe')).toBe('1.0.0');
    expect(parseInstallerVersion('CERTALOOM_1.2.10_x64_en-US.msi')).toBe('1.2.10');
    expect(parseInstallerVersion('CERTALOOM_2.0.0-beta.1_x64-setup.exe')).toBe('2.0.0-beta.1');
    expect(parseInstallerVersion('installer.exe')).toBeNull();
  });

  it('picks the highest version, preferring the setup.exe, and ignores other files', () => {
    const latest = pickLatestInstaller(
      [
        { name: 'CERTALOOM_1.0.0_x64-setup.exe', created_at: '2026-12-01' },
        { name: 'CERTALOOM_1.0.10_x64_en-US.msi', created_at: '2026-12-03' },
        { name: 'CERTALOOM_1.0.10_x64-setup.exe', created_at: '2026-12-03' },
        { name: 'CERTALOOM_1.0.10_x64-setup.exe.sha256', created_at: '2026-12-03' },
        { name: 'CERTALOOM_1.0.9_x64-setup.exe', created_at: '2026-12-09' },
        { name: 'CERTALOOM_9.9.9_amd64.deb', created_at: '2026-12-09' },
        { name: 'CERTALOOM_1.1.0-beta.1_x64-setup.exe', created_at: '2026-12-10' },
      ],
      'windows'
    );
    expect(latest?.name).toBe('CERTALOOM_1.1.0-beta.1_x64-setup.exe');

    const stable = pickLatestInstaller(
      [
        { name: 'CERTALOOM_1.1.0_x64-setup.exe' },
        { name: 'CERTALOOM_1.1.0-beta.1_x64-setup.exe' },
        { name: 'CERTALOOM_1.1.0_x64_en-US.msi' },
      ],
      'windows'
    );
    expect(stable?.name).toBe('CERTALOOM_1.1.0_x64-setup.exe');
  });

  it('returns nothing when no installer has been published', () => {
    expect(pickLatestInstaller([], 'windows')).toBeNull();
    expect(pickLatestInstaller([{ name: 'notes.txt' }, { name: 'x.exe.sha256' }], 'windows')).toBeNull();
  });

  it('keeps signed download links short-lived', () => {
    expect(INSTALLER_URL_TTL_SECONDS).toBeGreaterThan(0);
    expect(INSTALLER_URL_TTL_SECONDS).toBeLessThanOrEqual(300);
  });

  it('keeps the Edge Function copy in step with the shared source', () => {
    const source = read('packages/shared/src/phase031.ts');
    const copy = read('supabase/functions/desktop-download/installers.ts');
    expect(copy.endsWith(source)).toBe(true);
  });
});

describe('Phase 03.1: desktop session storage keys', () => {
  it('accepts the Supabase auth keys for this project and nothing else', () => {
    const projectRef = 'secdqrqshfjfadtutafm';
    // supabase-js derives its storage key from the project URL's first hostname label.
    expect(DESKTOP_SECURE_KEY_PATTERN.test(`sb-${projectRef}-auth-token`)).toBe(true);
    expect(DESKTOP_SECURE_KEY_PATTERN.test(`sb-${projectRef}-auth-token-code-verifier`)).toBe(true);
    expect(DESKTOP_SECURE_KEY_PATTERN.test('certaloom-theme')).toBe(false);
    expect(DESKTOP_SECURE_KEY_PATTERN.test('sb-x-auth-token.0')).toBe(false);
    expect(DESKTOP_SECURE_KEY_PATTERN.test('sb-PROJECT-auth-token')).toBe(false);
  });
});

describe('Phase 03.1: web and desktop experiences', () => {
  it('the website keeps its public pages and the download flow', () => {
    const web = routeAvailability('web');
    expect(web.marketingLanding).toBe(true);
    expect(web.desktopDownload).toBe(true);
    expect(web.passwordResetLink).toBe(true);
    expect(web.privacy).toBe(true);
    expect(web.router).toBe('browser');
  });

  it('the desktop app never shows the marketing page or offers the installer', () => {
    const desktop = routeAvailability('desktop');
    expect(desktop.marketingLanding).toBe(false);
    expect(desktop.desktopDownload).toBe(false);
    expect(desktop.passwordResetLink).toBe(false);
    expect(desktop.router).toBe('hash');
  });

  it('the download route sits inside the protected route group', () => {
    const app = read('apps/web/src/App.tsx');
    const protectedStart = app.indexOf('<Route element={<ProtectedRoute />}>');
    const download = app.indexOf('path="/download"');
    expect(protectedStart).toBeGreaterThan(-1);
    expect(download).toBeGreaterThan(protectedStart);
  });

  it('password reset emails land on a page that can set the new password', () => {
    const auth = read('apps/web/src/pages/AuthPages.tsx');
    expect(auth).toContain("authRedirectUrl('/reset-password')");
    expect(read('apps/web/src/pages/ResetPasswordPage.tsx')).toContain('updatePassword(supabase');
  });
});

describe('Phase 03.1: desktop security configuration', () => {
  const conf = JSON.parse(read('apps/desktop/src-tauri/tauri.conf.json'));
  const capability = JSON.parse(read('apps/desktop/src-tauri/capabilities/main.json'));
  const permissions: (string | { identifier: string; allow?: { url: string }[] })[] = capability.permissions;
  const ids = permissions.map((p) => (typeof p === 'string' ? p : p.identifier));

  it('grants no shell, process, filesystem or broad default permissions', () => {
    for (const id of ids) {
      expect(id).not.toMatch(/^(shell|fs|process|http|dialog|updater):/);
      expect(id).not.toBe('core:default');
    }
    expect(ids).toEqual(
      expect.arrayContaining(['allow-secure-store-get', 'allow-secure-store-set', 'allow-secure-store-delete'])
    );
  });

  it('only lets the app open https and mailto links', () => {
    const opener = permissions.find((p) => typeof p !== 'string' && p.identifier === 'opener:allow-open-url');
    expect(opener && typeof opener !== 'string' ? opener.allow?.map((a) => a.url) : []).toEqual([
      'https://*',
      'mailto:*',
    ]);
  });

  it('loads the desktop build, not the public website, under a strict CSP', () => {
    expect(conf.build.frontendDist).toBe('../../web/dist-desktop');
    expect(conf.app.withGlobalTauri).toBe(false);
    // freezePrototype is off: a bundled dependency assigns toString on load and crashes under it
    // (found by launching the desktop build). script-src 'self' still blocks injected scripts.
    const csp: Record<string, string> = conf.app.security.csp;
    const all = Object.values(csp).join(' ');
    expect(all).not.toContain("'unsafe-eval'");
    expect(all).not.toMatch(/(^|\s)\*(\s|$)/);
    expect(all).not.toContain('*.supabase.co');
    expect(csp['script-src']).toBe("'self'");
    expect(csp['object-src']).toBe("'none'");
  });
});

describe('Phase 03.1: secrets and RLS', () => {
  function listFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      return statSync(full).isDirectory() ? listFiles(full) : [full];
    });
  }

  it('no client code references the service-role key', () => {
    const clientDirs = ['apps/web/src', 'packages/services/src', 'packages/shared/src', 'packages/ui/src', 'apps/desktop/src-tauri/src'];
    for (const dir of clientDirs) {
      for (const file of listFiles(path.join(root, dir))) {
        // Matches real usage (env var names, the role claim, JWT-shaped secrets), not prose in comments.
        expect(readFileSync(file, 'utf8'), file).not.toMatch(/SERVICE_ROLE_KEY|['"]service_role['"]|sb_secret_/);
      }
    }
  });

  it('the Phase 03.1 migration only adds: no dropped policies, no disabled RLS, private bucket', () => {
    const sql = read('supabase/migrations/20261225000001_phase031_desktop_distribution.sql').toLowerCase();
    expect(sql).not.toMatch(/drop\s+policy|disable\s+row\s+level\s+security|drop\s+table|alter\s+policy/);
    expect(sql).toContain("('installers', 'installers', false");
    expect(sql).not.toMatch(/create\s+policy[^;]*installers/);
  });
});
