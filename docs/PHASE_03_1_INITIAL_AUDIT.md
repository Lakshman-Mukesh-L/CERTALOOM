# Phase 03.1 — Initial Audit

Audit date: 25 December 2026. Commit audited: `2e1f9bd` (`main`).
Scope: repository, Tauri 2 scaffold, authentication, Supabase project `secdqrqshfjfadtutafm` (read-only inspection), build tooling.

Status labels follow the Phase 03.1 specification.

---

## 1. Baseline verification (before any Phase 03.1 change)

| Command | Result |
|---|---|
| `npm ci` | Passed |
| `npm run typecheck` | Passed (shared, services, ui, web) |
| `npm test` | Passed: 4 test files, 36 tests |
| `npm run build` | Passed (Vite production build) |
| Tauri build | Not run: the scaffold cannot build (see §4) |

There are no pre-existing failures. Any later failure is new.

## 2. Existing architecture

```text
apps/web        React 18 + Vite 6 + Tailwind + TanStack Query + React Router 7 (deployed to Vercel)
apps/desktop    Tauri 2 scaffold (src-tauri only, no frontend of its own)
packages/shared Types, Zod schemas, constants, helpers (Phase 01–03)
packages/services Supabase client factory, auth, profiles, preferences, certificates, storage,
                AI extraction client, discovery, learning, recommendations, verification
packages/ui     Button, Card, Input/Select/Textarea, Badge
supabase/       4 migrations, 2 seeds, 1 Edge Function source (extract-certificate)
tests/          unit (3 files) + integration (1 file), Vitest
```

Business logic already lives in `@certaloom/services` and `@certaloom/shared`, not in React components. This is the right base for a second client: the desktop app can reuse the service layer without duplication.

## 3. Web application

- **Routes:** public `/`, `/login`, `/register`, `/forgot-password`, `/showcase/:slug`; protected app routes under `ProtectedRoute` + `AppLayout` (overview, vault, explore, issuers, compare, learning, verification, reviewer, showcase, assistant, submit, admin, profile, settings).
- **Navigation groups:** Your records, Discover, Review (admins and moderators only), Account.
- **Landing page:** redesigned in black and white with the animated hero record (`components/landing/HeroRecord.tsx`). It has no desktop section, no privacy page and no download flow.
- **Deployment:** Vercel project `certaloom`, root `apps/web`, SPA rewrite in `apps/web/vercel.json`, environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## 4. Existing desktop implementation

| Item | Finding | Status |
|---|---|---|
| `apps/desktop/package.json` | `tauri dev` / `tauri build`, depends on `@tauri-apps/cli ^2.1.0` | Present |
| `src-tauri/Cargo.toml` | Declares a `[lib]` crate (`certaloom_desktop_lib`) | **Broken**: there is no `src/lib.rs`, so `cargo build` fails |
| `src-tauri/src/main.rs` | Default builder, no commands, no plugins | Minimal |
| `tauri.conf.json` | Identifier `com.certaloom.vault`, product `CERTALOOM` 1.0.0, window 1280×820 (min 900×640), `bundle.targets: "all"` | Present |
| Frontend | `frontendDist: ../../web/dist`, the whole public website | **Wrong experience**: the app would open the marketing landing page |
| Icons | `src-tauri/icons/` does not exist | **Missing**: `tauri build` requires icons |
| Capabilities | `src-tauri/capabilities/` does not exist | **Missing**: no explicit permission set |
| CSP | Allows `fonts.googleapis.com` / `fonts.gstatic.com` | Outdated: fonts are now self-hosted, so these hosts can be removed |
| Navigation / external links | No restriction or handler | Missing |
| `Cargo.lock` | Not committed | Missing (needed for reproducible builds) |

Conclusion: the desktop app has never been built. Phase 03.1 must create its entry, permissions, icons, and authentication rather than adjust an existing one.

## 5. Authentication architecture

- **Client:** `createCertaloomClient` in `packages/services/src/client.ts` with `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`. Sessions persist to `localStorage` (supabase-js default).
- **Service functions:** `signUp` (with `emailRedirectTo`), `signIn` (email and password), `signOut`, `resetPassword` (with `redirectTo`), `updatePassword`, `getCurrentUser`, `getSession`.
- **React state:** `AuthProvider` / `useAuth` in `apps/web/src/hooks/useAuth.tsx` (session, user, profile, sign out).
- **Providers in use (live project):** `email` only. No OAuth provider has any identities, so desktop OAuth is out of scope until one is enabled.
- **Roles:** `user_roles` table with `has_role` and `is_moderator_or_admin` (SECURITY DEFINER). One admin exists.

### Gaps found

1. **Password recovery is incomplete (existing bug).** `ForgotPasswordPage` sends a reset email that redirects to `/login`, but no page lets the user set a new password. `updatePassword` exists in the service layer but nothing calls it. Recovery links therefore sign the user in without a way to change the password.
2. **Supabase Auth redirect settings** still point at `http://localhost:5173` in `supabase/config.toml`. The hosted project's Site URL and redirect allow-list must include `https://certaloom.vercel.app` (dashboard setting, not verifiable through the tools used here).
3. **Desktop session storage:** `localStorage` inside a Tauri WebView is a plain file on disk. Desktop needs an OS-backed store (Windows Credential Manager, macOS Keychain, Secret Service on Linux).

## 6. Supabase project (live, read-only inspection)

| Check | Result |
|---|---|
| Tables in `public` | 20, all with RLS enabled |
| Policies (`public` + `storage`) | 50 |
| Storage buckets | `certificates` (private) |
| Auth providers with users | `email` (1 user) |
| Edge Functions deployed | **None.** `extract-certificate` exists in the repo but is not deployed, so AI extraction falls back or fails in production |
| Migration history table | Empty: migrations were applied through the SQL editor, not the CLI |

### Security advisor warnings (existing, not introduced by Phase 03.1)

| Warning | Detail |
|---|---|
| Function search path mutable | `public.handle_updated_at` |
| Extension in public | `pg_trgm` |
| SECURITY DEFINER callable by `anon` | `handle_new_user`, `has_role`, `is_moderator_or_admin` |
| SECURITY DEFINER callable by `authenticated` | same three functions |
| Leaked password protection | Disabled (Auth setting) |

`handle_new_user` is a trigger function and should not be callable over the API. `has_role` and `is_moderator_or_admin` leak only whether a user ID holds a role, but `anon` access is still unnecessary. These are fixable with a new additive migration (revoke `EXECUTE`, set `search_path`), without touching existing migrations or weakening RLS.

## 7. Reusable for desktop

- All of `@certaloom/services` and `@certaloom/shared` (Supabase client factory, auth, profiles, preferences, certificates, storage, discovery, learning, verification).
- All of `@certaloom/ui` and the design tokens (`DESIGN.md`, `tailwind.config.js`, `styles/index.css`).
- Every authenticated page in `apps/web/src/pages` and `AppLayout`, provided the router is created per target rather than hard-coded.

## 8. Missing functionality for Phase 03.1

1. A desktop entry that opens to sign-in or the workspace, never the marketing page.
2. Tauri capabilities (least privilege), icons, a working `lib.rs`, CSP and navigation rules, external links opened in the system browser.
3. OS-backed session storage for the desktop client.
4. A set-new-password page (fixes the existing recovery bug for web and desktop).
5. Public website: desktop section, privacy and security page, download page behind sign-in.
6. Server-side download authorization: a private `installers` bucket and an Edge Function that checks the user's session and returns a short-lived signed URL.
7. Desktop build pipeline and release documentation.
8. Tests for routing, route protection, download authorization and the desktop storage adapter.

## 9. Security concerns

- Installer files can be copied and shared once downloaded. Signing in before download limits casual access only; the desktop app itself must require sign-in before any data loads. Documentation must not claim otherwise.
- Only the publishable key may ship in the web or desktop bundle. The service-role key must stay out of both, and out of the Edge Function's client-side calls.
- Tauri must not enable shell, process or broad filesystem permissions.
- Unsigned Windows installers trigger SmartScreen warnings and must not be presented as production releases.

## 10. Build environment and blockers

### Findings from your Windows machine

An earlier audit run on the Windows PC itself (by another assistant, same day) recorded:

- `npm run typecheck` and `npm run build` **fail locally** with `TS2307: Cannot find module '@certaloom/shared'`. OneDrive replaces the workspace junctions npm creates in `node_modules/@certaloom/`. `npm test` passes because Vitest aliases straight to the package sources.
- Rust (`rustc`, `cargo`, `rustup`) is **not installed**, so no Tauri build is possible there yet.
- Node 24.22.3 and npm 11.19.1 are installed (meet the `>=20` requirement).

Phase 03.1 adds TypeScript `paths` and Vite aliases that point at package sources, so typecheck and build no longer depend on those junctions. Moving the repository out of OneDrive is still recommended.


| Environment | Rust | Can build | Notes |
|---|---|---|---|
| Claude's cloud workspace (Linux x86-64) | rustc 1.97.0 | Linux `.deb` / `.AppImage` (needs `libwebkit2gtk-4.1-dev`, available) | Can verify the Rust crate compiles and the app starts |
| Your Windows PC | `~/.rustup` exists; MSVC Build Tools and WebView2 not verified | Windows `.msi` (WiX) and `-setup.exe` (NSIS) | **Only place a Windows installer can be built and tested properly** |
| The shell on your PC available to Claude | Linux VM, not Windows | No Windows build | Cannot run `tauri build` for Windows |

**Blocker for the Windows installer:** it must be built on your Windows machine (`npm run desktop:build`), or by a Windows CI runner such as GitHub Actions `windows-latest`. Claude cannot produce or verify a Windows installer from Linux and will not report one as built.

**Code signing:** no certificate exists. Releases will be unsigned and labelled as test builds until one is purchased (an OV or EV code-signing certificate, or Azure Trusted Signing).

## 11. Implementation plan (Stages 2–10)

| Stage | Work |
|---|---|
| 2 | Architecture and auth design: per-target router (`web` / `desktop`), storage adapter interface in `@certaloom/services`, download authorization design |
| 3 | Website: desktop section, privacy page, `/download` behind sign-in, set-new-password page |
| 4 | Tauri foundation: `lib.rs`, capabilities, icons, CSP, navigation guard, external links via the opener plugin, desktop Vite entry |
| 5 | Desktop auth: OS keychain session storage (Rust `keyring` command behind a narrow capability), session restore, expiry handling, sign out clears keychain |
| 6 | Shared data: same Supabase project and services; offline and expired-session states |
| 7 | Desktop shell: own entry route, error boundary, lifecycle (focus refetch), no marketing page |
| 8 | Tests: routing, guards, storage adapter, download function contract; security checks; regression |
| 9 | Build: Linux build verified here; Windows build instructions and GitHub Actions workflow; unsigned test release |
| 10 | Docs: architecture, authentication, desktop security, build and release, completion report |

Phase 03.2 (personalized welcome screen, Hall of Achievement) and Phase 04 are out of scope and will not be started.
