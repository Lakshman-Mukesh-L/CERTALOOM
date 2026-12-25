# CERTALOOM — Phase 03.1 Initial Repository Audit

**Date:** 2026-12-25  
**Phase:** 03.1 — Desktop-First Transformation  
**Repository:** `C:\Users\laksh\OneDrive\Desktop\improvement-scope\certificate manager`

---

## 1. Existing Monorepo Architecture

```text
apps/
  web/        React 18 + Vite 6 + TypeScript + Tailwind + TanStack Query + Zod
  desktop/    Tauri 2 scaffold (Cargo.toml, build.rs, src/main.rs, tauri.conf.json)
packages/
  shared/     @certaloom/shared — types, Zod schemas, constants, utils, phase02, phase03
  services/   @certaloom/services — Supabase client, auth, profiles, certificates, storage, ai,
              discovery, learning, recommendations, verification
  ui/         @certaloom/ui — Button, Card, Input, Badge, cn()
supabase/
  migrations/ 0001_initial_schema, 0002_storage_policies, 0003_phase02, 0004_phase03
  seed/       001_categories, 002_phase02_categories
  functions/  extract-certificate Edge Function
tests/
  unit/       validation.test.ts (11), phase02.test.ts (11), phase03.test.ts (11)
  integration/ services.test.ts (3)
```

## 2. Baseline Verification Results (Pre-Change)

| Command | Exit | Result | Notes |
| --- | --- | --- | --- |
| `npm run typecheck` | `2` | **FAILED (existing)** | `@certaloom/shared` passed; `@certaloom/services` failed with `TS2307: Cannot find module '@certaloom/shared'`. Root cause: OneDrive broke Windows workspace junctions inside `node_modules/@certaloom/` (created real nested folder `node_modules/@certaloom/shared/shared` alongside `.shared-NjlVAkhN` junction). |
| `npm test` | `0` | **PASSED** | 4/4 test files, 36/36 tests passed (`vitest.config.mts` aliases directly to `packages/*/src`). |
| `npm run build` | `2` | **FAILED (existing)** | Same `TS2307` in `@certaloom/services` during workspace build. |
| `rustc --version` | N/A | **BLOCKED** | Rust toolchain (`rustc`, `cargo`, `rustup`) is **not installed** in this environment. |
| `node --version` | `0` | `v24.22.3` | Meets `>=20.0.0`. |
| `npm --version` | `0` | `11.19.1` | Available. |

## 3. Existing Desktop Implementation (`apps/desktop`)

- `package.json`: `@certaloom/desktop` with `@tauri-apps/cli: ^2.1.0`, scripts `dev` and `build`.
- `src-tauri/tauri.conf.json`:
  - `productName`: `CERTALOOM`
  - `identifier`: `com.certaloom.vault`
  - `version`: `1.0.0`
  - `frontendDist`: `../../web/dist` (shares the exact web UI build — opens the marketing landing page in desktop by default!).
  - `bundle.targets`: `"all"` (not scoped to validated platforms).
  - `icons`: missing (`src-tauri/icons/` directory does not exist).
  - `capabilities`: missing (`src-tauri/capabilities/` directory does not exist — required by Tauri 2).
- `src-tauri/Cargo.toml`:
  - Declares `[lib] name = "certaloom_desktop_lib"`, but `src/lib.rs` does not exist (existing compile defect).
  - Dependencies: `tauri = "2"`, `serde`, `serde_json`. No keyring/store plugin yet for OS-backed session storage.
- `src-tauri/src/main.rs`: Minimal `tauri::Builder::default().run(...)` wrapper with no lifecycle hooks, navigation restrictions, or capability enforcement.

## 4. Existing Web Implementation (`apps/web`)

- Entry: `apps/web/src/main.tsx` → `App.tsx`.
- Routing (`BrowserRouter`):
  - Public: `/`, `/login`, `/register`, `/forgot-password`, `/showcase/:slug`
  - Protected (`ProtectedRoute` → `AppLayout`): `/dashboard`, `/vault`, `/vault/:id`, `/explore`, `/explore/:slug`, `/organizations`, `/organizations/:slug`, `/compare`, `/learning`, `/verification`, `/verification/:id`, `/reviewer`, `/showcase`, `/assistant`, `/submit`, `/admin`, `/profile`, `/settings`
- No `/download` (authenticated desktop installer access) route exists.
- No runtime detection separating **public website** vs **desktop application** entry experience (desktop currently loads the marketing `LandingPage` at `/`).
- No React ErrorBoundary wrapping the application shell.

## 5. Authentication & Supabase Architecture

- `apps/web/src/lib/supabase.ts` initializes `@certaloom/services` `initSupabaseClient({ url, anonKey })` using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- `packages/services/src/client.ts` hardcodes default browser `localStorage` session persistence (`persistSession: true, autoRefreshToken: true, detectSessionInUrl: true`) with no pluggable storage adapter for desktop OS-backed storage.
- `apps/web/src/hooks/useAuth.tsx` manages session/user/profile state and auth listener cleanly; supports sign-in, sign-up, password reset, and sign-out.
- No OAuth providers are currently wired in the UI or enabled in Supabase (`/auth/v1/settings` confirmed `email: true` only).
- **Important:** `apps/web/.env` and root `.env` contain only client-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (no `service_role` keys).

## 6. Security Concerns Identified

1. **Missing Tauri 2 capabilities (`src-tauri/capabilities/`):** No explicit least-privilege permission boundary defined.
2. **CSP gaps in `tauri.conf.json`:** Missing `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, and `form-action 'self'`.
3. **No navigation guard / external link policy in desktop Rust shell:** `main.rs` should restrict webview navigation to trusted origins (`tauri://localhost`, `http://localhost:5173`, `https://tauri.localhost`) and block arbitrary external redirects.
4. **No pluggable session storage adapter:** `createCertaloomClient` does not yet accept a custom `storage` adapter so desktop can avoid raw `localStorage` when OS-backed keyring storage is attached.
5. **No authenticated installer download authorization:** No `/download` route or Edge Function / signed-URL contract exists yet for installer access.
6. **Overbroad `bundle.targets: "all"`:** Should be scoped to supported Windows targets until macOS/Linux builds are validated.
7. **Broken workspace junction in `node_modules/@certaloom/*`:** OneDrive sync issue blocking `tsc` module resolution across workspaces.

## 7. Reusable Components & Preservation List

- **Preserved unchanged in behavior:**
  - All Supabase migrations (`0001`–`0004`), seeds, and RLS policies.
  - All Phase 01 & Phase 02 & Phase 03 pages (`Your records`, `Discover`, `Review`, `Account`, including `LearningPage`).
  - All `@certaloom/shared` schemas/types and `@certaloom/services` domain modules.
  - `apps/web/src/components/landing/HeroRecord.tsx`, `Logo.tsx`, `ThemeToggle.tsx`, `DESIGN.md`.

## 8. Implementation Plan (Phase 03.1 Only)

1. Fix TypeScript/Vite workspace resolution aliases so `typecheck` and `build` run cleanly even under OneDrive.
2. Add platform/runtime abstraction (`@certaloom/shared` / `apps/web/src/lib/runtime.ts`) distinguishing `web` vs `desktop` (Tauri 2 detection via `window.__TAURI_INTERNALS__`).
3. Add pluggable `storage` adapter option to `createCertaloomClient()` in `@certaloom/services` + desktop secure-storage adapter interface (documented bridge to Rust/OS keyring without storing secrets in logs/plaintext).
4. Add `ErrorBoundary` and desktop-aware `AppEntry` / `DesktopShell` foundation (desktop opens `/login` or `/dashboard` directly — **never** the marketing landing page; no Phase 03.2 welcome screen).
5. Enhance `LandingPage` with desktop promotion section ("Experience CERTALOOM Desktop", privacy recommendation copy without unsupported privacy claims), feature discovery, and auth actions.
6. Add `/download` authenticated installer access page (`DownloadPage.tsx`) + Supabase Edge Function `get-desktop-installer/index.ts` (server-side JWT validation + short-lived signed Storage URL; never exposes service-role keys). Honest platform availability (Windows-first, clearly stating installer is pending native Rust build/signing).
7. Harden Tauri 2 scaffold: add `src/lib.rs`, harden `src/main.rs` (navigation guard, clean lifecycle), add `capabilities/default.json` (least-privilege), harden CSP and `tauri.conf.json` (Windows targets, metadata, icons spec).
8. Add comprehensive Phase 03.1 unit tests (`tests/unit/phase03_1.test.ts`).
9. Run `npm run typecheck`, `npm test`, `npm run build` and verify zero regressions.
10. Write all required Phase 03.1 documentation (`ARCHITECTURE`, `AUTHENTICATION`, `DESKTOP_SECURITY`, `BUILD_AND_RELEASE`, `COMPLETION_REPORT`).

## 9. Known Blockers

- **Rust / Cargo toolchain unavailable:** Native `tauri build` / Windows `.msi`/`.exe` installer compilation **cannot** be executed in this environment. Must be reported honestly as **Blocked** until Rust + MSVC Build Tools + WebView2 are installed.
- **Code signing certificate:** Not provisioned in this environment; required before distributing production Windows installers.
- **Existing `node_modules/@certaloom/*` junction corruption:** Caused by OneDrive; mitigated in TS/Vite config aliases so builds and typecheck succeed reliably.
