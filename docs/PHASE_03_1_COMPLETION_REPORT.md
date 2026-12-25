# Phase 03.1 — Completion Report

Date: 25 December 2026. Base commit: `2e1f9bd`. Changes are uncommitted in the working tree.

**Overall status: implemented and locally verified, deployment pending.** Phase 03.1 is not complete by its own Definition of Done until three things happen: the Supabase migration and Edge Function are applied (they need the project owner's approval), the first Windows build runs on GitHub Actions, and that installer is tested on a Windows PC.

## 1. Initial audit findings

See `PHASE_03_1_INITIAL_AUDIT.md`. In short:

- The Tauri scaffold could not compile: missing `lib.rs`, icons and capabilities, and it pointed at the marketing site.
- Password reset was broken: no page set the new password.
- Desktop sessions would have been a plain `localStorage` file.
- No Edge Functions were deployed (`extract-certificate` included).
- Five security advisor warnings.
- Locally on Windows, OneDrive breaks npm workspace links, and Rust is not installed.

## 2. Architecture before and after

**Before:** one website plus a non-building desktop wrapper around that website.
**After:** one codebase with two builds (`web`, `desktop`), one service layer and one Supabase project. See `PHASE_03_1_ARCHITECTURE.md`.

## 3. Website improvements — Locally verified

- **Landing page:** headline "Your achievements deserve a place.", Get started / Explore CERTALOOM / Sign in, eight capabilities (career roadmaps marked *Planned*), and the "Experience CERTALOOM Desktop" section with **Get CERTALOOM Desktop**.
- **New pages:** `/privacy` (public), `/download` (signed in only), `/reset-password` (fixes the recovery bug).
- **Navigation:** Features, Desktop app and Privacy in the header; Privacy and Desktop app in the footer; "Get the desktop app" in the website sidebar.

## 4. Installer access — Implemented and locally verified; deployment pending

- Signed-out visitors who click **Get CERTALOOM Desktop** go to sign-in with "Sign in to download CERTALOOM Desktop", then return to `/download`.
- `/download` calls `desktop-download`. The function checks the JWT and `auth.getUser()`, reads the private `installers` bucket with the service role, and returns a **60-second** signed URL with version, size and SHA-256. With nothing published it says so plainly.
- **Not deployed:** applying the migration was blocked by auto mode (it changes the production database), so the bucket and function do not exist on the live project yet. Until they do, `/download` shows "We could not check for a download."
- The site never claims that signing in prevents installer redistribution.

## 5. Desktop application — Locally verified (Linux); Windows not yet built

- Own entry: restores the session from the OS credential store, then opens the workspace or sign-in. Never shows the marketing page.
- Window 1280×820, minimum 1024×680, centred, app icon from the CERTALOOM mark.
- Same authenticated pages and navigation as the website. No download page inside the app.
- Error boundary, offline banner, "Your session ended" handling, and the desktop version shown in the sidebar.
- Linux release build launched in a virtual display and rendered the sign-in screen.

## 6. Authentication — Implemented; live sign-in not tested

- Email and password only (the only method in use). Sign up, forgot password, reset password, restore, expiry, sign out, protected routes.
- Auth emails always link to the website; the desktop says so.
- Sessions on desktop go to Windows Credential Manager, macOS Keychain or Linux Secret Service through three allow-listed commands, chunked under the Windows size limit. If no store is available, the session lives in memory for that run only.
- Live sign-in against Supabase was **not tested**: Claude's workspace cannot reach the project over the network, and Claude does not type passwords. All flows were exercised against a simulated backend and keychain (§11).

## 7. Shared backend — Completed

Same client factory, same project reference, same user identity and records. No second database and no desktop copies. Data refreshes on focus and reconnect.

## 8. Security audit findings

- **Tauri:** least-privilege capability (no shell, process, filesystem or HTTP), app commands denied unless granted, strict CSP pinned to this Supabase project, navigation guard with tests, external links to the system browser, `withGlobalTauri: false`.
- **`freezePrototype` disabled:** with it on, a bundled dependency crashed on load (blank window, found by launching the build). Documented, with `script-src 'self'` retained.
- **No service-role key in client code:** enforced by a test.
- **Open-redirect protection** on post-sign-in paths.
- **Advisor fixes written, not applied:**
  - revoke API access to `handle_new_user`
  - revoke `anon` access to the two role checks
  - pin `handle_updated_at`'s search path
- **Still open:** `pg_trgm` in the `public` schema; leaked password protection off (dashboard setting).
- **RLS:** no policy changed; the new migration only adds a private bucket and tightens grants.

## 9. New files

```text
.github/workflows/desktop-build.yml
apps/desktop/icons/app-icon.png
apps/desktop/src-tauri/Cargo.lock
apps/desktop/src-tauri/capabilities/main.json
apps/desktop/src-tauri/icons/*  (generated from the CERTALOOM mark)
apps/desktop/src-tauri/src/lib.rs
apps/desktop/src-tauri/src/navigation.rs
apps/desktop/src-tauri/src/secure_store.rs
apps/web/.env.desktop
apps/web/src/components/AppErrorBoundary.tsx
apps/web/src/components/ConnectionBanner.tsx
apps/web/src/components/DesktopLinkGuard.tsx
apps/web/src/pages/DesktopEntry.tsx
apps/web/src/pages/DownloadPage.tsx
apps/web/src/pages/PrivacyPage.tsx
apps/web/src/pages/ResetPasswordPage.tsx
apps/web/src/platform/index.ts
apps/web/src/platform/desktop.ts
apps/web/src/routing.ts
docs/PHASE_03_1_*.md  (6 files)
packages/services/src/desktop/index.ts
packages/shared/src/phase031.ts
scripts/sync-edge.mjs
supabase/functions/desktop-download/index.ts
supabase/functions/desktop-download/installers.ts
supabase/migrations/20261225000001_phase031_desktop_distribution.sql
tests/integration/desktop.test.ts
tests/unit/phase031.test.ts
```

## 10. Modified files

```text
.gitignore, package.json, package-lock.json, tsconfig.base.json
apps/desktop/package.json, apps/desktop/src-tauri/{Cargo.toml,build.rs,src/main.rs,tauri.conf.json}
apps/web/{package.json,tsconfig.json,vite.config.ts,vite-env.d.ts}
apps/web/src/{App.tsx,lib/supabase.ts,hooks/useAuth.tsx,layouts/AppLayout.tsx}
apps/web/src/components/ProtectedRoute.tsx
apps/web/src/pages/{AuthPages.tsx,LandingPage.tsx}
packages/services/{tsconfig.json,src/client.ts,src/index.ts}
packages/shared/src/index.ts, packages/ui/tsconfig.json
```

No existing test was removed or weakened. No existing migration was edited.

## 11. Test counts

| Suite | Before | After |
|---|---|---|
| Vitest (`npm test`) | 4 files, 36 tests | **6 files, 61 tests, all passing** |
| Rust (`npm run desktop:test`) | none (did not compile) | **7 tests, all passing** |
| End-to-end checks on the built web and desktop bundles (simulated Supabase and Tauri bridge; harness kept outside the repository) | — | **25/25 passing** |
| Accessibility (axe, WCAG 2 A/AA, light and dark) on `/`, `/privacy`, `/reset-password`, `/login`, `/download` | — | **0 violations** |

## 12. Typecheck

`npm run typecheck`: **passed** (shared, services, ui, web).

## 13. Web build

`npm run build`: **passed**. `npm run build:desktop-frontend`: **passed** (no source maps).

## 14. Desktop build

| Target | Result |
|---|---|
| Linux x64 (Claude's workspace, rustc 1.97) | **Locally verified:** `.deb` 3.0 MB and `.AppImage` 78 MB built; app launched to sign-in |
| Windows x64 | **Not built yet:** GitHub Actions workflow added; first run pending (needs the two repository variables) |
| macOS | **Not started** |

## 15. Supported platforms

Windows 10/11 x64 is the only platform offered for download, once the first build passes and has been tested. Linux builds, but is not offered.

## 16. Deployment requirements

1. **Approve and apply** `supabase/migrations/20261225000001_phase031_desktop_distribution.sql` on project `secdqrqshfjfadtutafm`.
2. **Deploy** the `desktop-download` Edge Function (`verify_jwt` on).
3. **Supabase Auth settings:**
   - Site URL `https://certaloom.vercel.app`
   - redirect URL `https://certaloom.vercel.app/**`
   - turn on leaked password protection
4. **GitHub repository variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
5. **Windows build:** run the workflow, test the installer on Windows, and upload the `.exe` and `.sha256` to `installers/windows/`.
6. **Vercel:** deploys the website on push; no new variables are required (`VITE_PUBLIC_SITE_URL` defaults to `https://certaloom.vercel.app`).

## 17. Known issues

- Releases are unsigned: SmartScreen will warn.
- On Linux without a keyring daemon, sessions are not remembered between launches (by design: no plain-file fallback).
- Supabase `pg_trgm` is in the `public` schema.
- `extract-certificate` is not deployed, so document assistance uses the local fallback on the live site. This predates Phase 03.1.
- No legal privacy policy or terms of service. `/privacy` explains product behaviour only.

## 18. Remaining tasks

The deployment steps in §16; a Windows smoke test (install, sign in, restart and restore, sign out, offline); code signing; macOS build (later phase).

## 19. Phase 03.2

**Phase 03.2 has not started.** No personalised welcome screen, Hall of Achievement, LinkedIn sharing, AI integration ecosystem or Phase 04 work was done. `DesktopEntry` is a structural entry point only.
