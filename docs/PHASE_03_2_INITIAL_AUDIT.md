# Phase 03.2 — Initial audit

Date: 25 December 2026. Audited against the code in the repository, not the Phase 03.1 report.

## Baseline checks (before any Phase 03.2 change)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` (Vitest) | 6 files, 61 tests, all pass |
| `npm run build` | Pass |
| Desktop commands available | `npm run build:desktop-frontend` (Vite `--mode desktop`), `npm run desktop:test` (cargo test), `npm run desktop:build` (Tauri bundle), GitHub Actions `desktop-build.yml` |
| Windows installer | Built by GitHub Actions run #2 (commit cc1c146): `certaloom-windows-unsigned`, 4.35 MB. Not yet installed and tested on a Windows PC. |

## Phase 03.1 state, verified in code

| Area | Finding |
|---|---|
| Desktop entry | `apps/web/src/pages/DesktopEntry.tsx`. Shows the mark while the session restores, then goes to `/dashboard` (signed in) or `/login`. Its comment says the welcome screen is Phase 03.2. |
| Routing | `routing.ts` decides routes per build target. Desktop uses `HashRouter` and has no marketing page. |
| Authentication | `useAuth.tsx`: `getSession()` restore, `onAuthStateChange`, `sessionEnded` flag for expiry, profile loaded into context after sign-in. |
| Session restore | Desktop session stored in the OS keychain (Rust `keyring`), with an in-memory fallback. |
| Protected routes | `ProtectedRoute.tsx` redirects to `/login` and passes `reason: 'expired'` when the session ended. |
| Window | Created in `src-tauri/src/lib.rs`: 1280×820, minimum 1024×680, resizable, centred. No fullscreen. |
| CSP | `img-src 'self' data: blob: https://<project>.supabase.co`. Avatar URLs on other hosts will not load in the desktop app. |

**Open Phase 03.1 items (do not block 03.2):** the `installers` bucket migration and the `desktop-download` Edge Function are not deployed yet (they wait for the owner's approval), and the Windows installer has not been run on a real PC. Phase 03.2 does not depend on either.

## Profile data

Table `public.profiles` (RLS: each user can read and update only their own row).

| Spec field | Existing column | Notes |
|---|---|---|
| Profile picture | `avatar_url` | Free-text URL the user types on the Profile page. |
| Full name | `full_name` | |
| Username | `username` | 3–40 characters, letters, numbers, `_`, `-`. |
| Short bio | `bio` | |
| Interested career | `career_interest` | |
| Professional headline | none | **Not added.** The spec marks it optional and says not to add duplicate fields; `career_interest` already covers the professional direction. |
| Visibility settings | none on `profiles` | The profile is always private to its owner (RLS). Public exposure only happens through the opt-in Showcase, which the welcome screen does not touch. |

Profile editing: `ProfilePage.tsx` → `updateProfile` / `updateAvatar`, then `refreshProfile()` in the auth context.

## Achievement data

All achievements live in one table, `public.certificates` (RLS: owner only, verified live: four policies, all `auth.uid() = user_id`). The type is the `credential_type` column, with eight values enforced by a check constraint:

`certification`, `course_completion`, `badge`, `license`, `diploma`, `bootcamp`, `workshop`, `other`.

There is no separate badge or credential table. The spec's three groups therefore overlap on one column and need a mapping. Resolved as a **partition**: every value belongs to exactly one group, so no record is counted twice and the three numbers add up to the Vault total.

| Welcome statistic | `credential_type` values |
|---|---|
| Certificates | `certification`, `course_completion`, `bootcamp`, `workshop` |
| Badges | `badge` |
| Credentials | `license`, `diploma`, `other` |

The `category` column (Cloud Computing, Data & Analytics…) is a subject area, not a type, so it is not used for these counts.

Live data check: the production `certificates` table currently has 0 rows, so every existing account will see the first-time state until records are added.

## Existing reusable pieces

- UI package: `Button`, `Badge`, `Card`, `Input`.
- App components: `Logo`/`LogoMark`, `ThemeToggle`, `ConnectionBanner`, `AppErrorBoundary`, `CertificateFormModal`.
- Design tokens: CSS variables `--ink`, `--paper`, `--wash`, `--rule`, `--muted`, `--seal`; Libre Caslon (display), IBM Plex Sans (body); `.frame-double` certificate frame motif; `.figures` tabular numerals; reduced-motion rule in global CSS.
- Data: TanStack Query; `['certificates', …]` and `['dashboard-stats', …]` keys are invalidated after every add, edit and delete.
- `getDashboardStats` loads the **whole** vault to compute the overview. Not suitable for a fast welcome screen.

## Gaps found

1. No welcome screen; desktop goes straight to `/dashboard`.
2. No lightweight count query; only the full-vault loader exists.
3. The profile lives only in auth context state, so edits made on the website do not reach an open desktop app until restart.
4. The query cache is never cleared on sign-out or account switch. Keys include the user id, so another user's data is not shown, but it stays in memory.
5. Sign-up and sign-in on desktop fall back to `/dashboard`.

## Proposed architecture

- `packages/shared/src/phase032.ts`: pure rules (type groups, counting, profile completion, greeting, name/initials, safe avatar URL, welcome message rotation, cache-clear decision).
- `packages/services/src/welcome/index.ts`: `getAchievementSummary` — three head-only count queries plus one limited recent query, all filtered by `user_id` on top of RLS.
- `apps/web/src/hooks/useWelcome.ts`: query hooks keyed by user id under the existing `['certificates', userId, …]` prefix, so existing invalidations refresh the welcome screen.
- `apps/web/src/pages/WelcomePage.tsx`: the screen (desktop only, inside `ProtectedRoute`, outside the workspace layout).
- `UserCacheGuard` in `App.tsx`: clears the query cache when the signed-in user changes or signs out.

## Plan

1. Shared rules and tests.
2. Service and tests (ownership filter, counts, limits, errors).
3. Hooks, page, routing (`/` → `/welcome` on desktop), login fallback, cache guard, profile query invalidation.
4. Browser checks against the desktop bundle with a simulated backend and keychain; Linux desktop build and launch.
5. Documentation and completion report.

## Blockers

None for Phase 03.2. The Phase 03.1 backend deployment (installer bucket, Edge Function) remains pending and is reported separately.
