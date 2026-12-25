# Phase 03.1 — Architecture

## Before and after

**Before:** one web app (`apps/web`) deployed to Vercel, plus a Tauri scaffold (`apps/desktop`) that pointed at the website's build and could not compile.

**After:** one codebase, two builds, one backend.

```text
CERTALOOM
├── Public website          apps/web, `vite build`                 → dist/          → Vercel
│   ├── Landing, features, desktop section, privacy page
│   ├── Sign in, create account, forgot password, reset password
│   └── /download (signed in only) → desktop-download Edge Function
├── Desktop application     apps/web, `vite build --mode desktop`  → dist-desktop/  → Tauri (apps/desktop)
│   ├── Start screen → sign in or workspace (no marketing page)
│   ├── Same authenticated pages and navigation as the website
│   └── Session in the OS credential store (lib.rs → keyring)
├── Shared UI               packages/ui + apps/web components and design tokens
├── Shared services         packages/services (one Supabase client factory, all data access)
├── Shared domain logic     packages/shared (types, Zod schemas, Phase 03.1 helpers)
└── Supabase backend        project secdqrqshfjfadtutafm (unchanged reference)
    ├── Postgres + RLS (unchanged policies)
    ├── Storage: certificates (private), installers (private, new)
    └── Edge Functions: desktop-download (new), extract-certificate (source only, not deployed)
```

## Build targets

`VITE_APP_TARGET` selects the experience at build time. It is set by `apps/web/.env.desktop`, which Vite loads in `desktop` mode.

| | Website (`web`) | Desktop (`desktop`) |
|---|---|---|
| Command | `npm run build` | `npm run desktop:build` (runs `build:desktop`, then Tauri) |
| Output | `apps/web/dist` | `apps/web/dist-desktop` |
| Router | `BrowserRouter` | `HashRouter` (works on every platform's app protocol without rewrites) |
| `/` | Landing page | `DesktopEntry`: restores the session, then opens the workspace or sign-in |
| `/download`, `/reset-password` | Yes | Not included |
| Session store | Browser `localStorage` | OS credential store |
| Source maps | Yes | No |

The route split lives in `apps/web/src/routing.ts` and is covered by tests.

## Platform boundary

`apps/web/src/platform/index.ts` is the only place that knows which target it is running in:

- `createAuthStorage()`: `undefined` on the web (browser default), keychain adapter on desktop.
- `openExternal(url)`: new tab on the web, system browser on desktop. Only https and mailto.
- `authRedirectUrl(path)`: auth emails always link to the public website, because the desktop app cannot receive links.
- `getDesktopVersion()`: the bundle version, desktop only.

`platform/desktop.ts` holds the Tauri bridge and is only imported behind `IS_DESKTOP`, a build-time constant, so the website bundle never calls Tauri.

## Shared backend and data consistency

- Both builds call `initSupabaseClient` from `@certaloom/services` with the same URL and publishable key. Same project, same user identity, same rows.
- No second database and no desktop-only copies of records.
- TanStack Query refetches on window focus and on reconnect, so a change made on one client appears on the other the next time it is focused or comes back online.
- Concurrent edits follow the existing last-write-wins behaviour of the service layer (unchanged).
- Offline: `ConnectionBanner` says so; queries retry on reconnect.
- Expired or revoked sessions: `AuthProvider` notices a `SIGNED_OUT` event the user did not trigger and routes to sign-in with a "Your session ended" notice.

## New and changed modules

| Module | Purpose |
|---|---|
| `packages/shared/src/phase031.ts` | Safe return paths, external-link checks, installer selection, key pattern, shared types |
| `packages/services/src/client.ts` | Optional `storage` and `detectSessionInUrl` in the client factory |
| `packages/services/src/desktop/index.ts` | `requestDesktopDownload()` |
| `apps/web/src/platform/*` | Platform boundary and Tauri bridge |
| `apps/web/src/routing.ts` | Per-target route availability |
| `apps/web/src/pages/{DownloadPage,PrivacyPage,ResetPasswordPage,DesktopEntry}.tsx` | New pages |
| `apps/web/src/components/{AppErrorBoundary,ConnectionBanner,DesktopLinkGuard}.tsx` | Resilience and link handling |
| `apps/desktop/src-tauri/src/{lib,navigation,secure_store}.rs` | Desktop runtime |
| `supabase/functions/desktop-download/` | Server-side download authorization |
| `supabase/migrations/20261225000001_phase031_desktop_distribution.sql` | Private installers bucket, advisor fixes |

## Out of scope (not started)

Phase 03.2: personalised welcome screen and Hall of Achievement. Phase 04. LinkedIn sharing. The full AI integration ecosystem.
