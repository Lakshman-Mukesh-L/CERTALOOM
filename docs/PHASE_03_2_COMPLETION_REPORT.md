# Phase 03.2 — Completion report

Date: 25 December 2026. Scope: personalised desktop welcome screen and Hall of Achievement entry only. Phase 03.3 and Phase 04 not started.

## 1. Initial audit findings

See `PHASE_03_2_INITIAL_AUDIT.md`. In short: Phase 03.1's desktop entry, keychain session and protected routes are present and work; the welcome screen did not exist; all achievements share one `certificates` table with eight `credential_type` values; the only stats loader read the whole vault; the profile was not refreshed after edits made elsewhere; the query cache was never cleared on sign-out. Baseline: typecheck pass, 61 tests pass, build pass.

## 2. Welcome screen design

See `PHASE_03_2_DESIGN_SPECIFICATION.md`. A quiet header, an identity block with a serif greeting, a single framed "hall" panel holding the headline, the main button and the three figures, an optional profile-completion line, and up to four recent records.

## 3. Personalised profile

Greeting from first name → username → generic; avatar → initials → icon; career and bio with friendly fallbacks that link to the Profile page; profile read as a user-scoped query so edits show up without a restart. **Status: Locally verified.**

## 4. Achievement statistics

Certificates, Badges and Credentials counted by `credential_type` groups that partition all eight types (no double counting; totals match the Vault). Head-only count queries filtered by the signed-in user. Failure shows dashes, never invented numbers. **Status: Locally verified.**

## 5. Recent achievements

Four most recent records (title, issuer, type, issue or added date, category, verified chip), each opening its Vault record; "View all N in the Vault" link; first-time invitation that opens the existing add-record form. **Status: Locally verified.**

## 6. "Reach Your Hall of Achievement"

Keyboard accessible, visible focus, press feedback, 150 ms fade (skipped with reduced motion), prefetches the workspace overview, opens `#/dashboard` with the existing session. The workspace logo returns to the welcome screen on desktop. **Status: Locally verified.**

## 7. Data integration

See `PHASE_03_2_DATA_INTEGRATION.md`. No schema, migration or RLS change.

## 8. New files

- `packages/shared/src/phase032.ts`
- `packages/services/src/welcome/index.ts`
- `apps/web/src/pages/WelcomePage.tsx`
- `apps/web/src/hooks/useWelcome.ts`
- `apps/web/src/components/UserCacheGuard.tsx`
- `tests/unit/phase032.test.ts`
- `tests/integration/welcome.test.ts`
- `docs/PHASE_03_2_INITIAL_AUDIT.md`, `docs/PHASE_03_2_DESIGN_SPECIFICATION.md`, `docs/PHASE_03_2_DATA_INTEGRATION.md`, `docs/PHASE_03_2_COMPLETION_REPORT.md`

## 9. Modified files

| File | Change |
|---|---|
| `packages/shared/src/index.ts` | Export Phase 03.2 rules |
| `packages/services/src/index.ts` | Export the welcome service |
| `apps/web/src/routing.ts` | `welcome` and `signedInHome` per target (desktop: on, `/welcome`; web: off, `/dashboard`) |
| `apps/web/src/App.tsx` | `/welcome` route inside `ProtectedRoute`; mount `UserCacheGuard` |
| `apps/web/src/pages/DesktopEntry.tsx` | Signed in → `/welcome`; sign-in returns to `/welcome` |
| `apps/web/src/pages/AuthPages.tsx` | Sign-in/sign-up fallback uses the target's home |
| `apps/web/src/pages/ProfilePage.tsx` | Invalidate `['profile']` after saving |
| `apps/web/src/layouts/AppLayout.tsx` | Desktop logo links to the welcome screen |

## 10. Test results

| Suite | Result |
|---|---|
| Vitest (`npm test`) | **8 files, 87 tests, all pass** (61 existing + 26 new: 14 unit, 12 integration). No existing test changed or removed. |
| Browser checks on the desktop bundle, simulated backend and keychain (`e2e032`, not in repo) | **55 / 55 pass**: personalisation, missing fields, counts by type, ownership filter, limits, profile and record updates, sign-out, account isolation (separate and in-place), first-time, missing profile row, network failure and retry, loading, expired session, reduced motion, window sizes |
| Phase 03.1 browser checks re-run (`e2e031`) | **25 / 25 pass**, with one expectation updated on purpose: a restored session now opens `#/welcome` instead of `#/dashboard`, and the welcome-message index is an allowed `localStorage` key |
| Accessibility (axe-core, WCAG 2 A/AA + best practice) | **0 violations**, light and dark, existing-user, first-time and error states |
| `cargo test` (`npm run desktop:test`) | 7 pass |

## 11. Typecheck

`npm run typecheck`: **pass** (shared, services, ui, web).

## 12. Build

`npm run build` (website): **pass**. `npm run build:desktop-frontend`: **pass**.

## 13. Desktop verification

- Linux release build (`npm run desktop:build`): **pass** (.deb, .rpm, .AppImage, pacman). The binary launched under a virtual display and opened the sign-in screen. **Locally verified.**
- The welcome screen inside the real Tauri window against the live Supabase project: **not tested**, because no test account credentials were available to sign in. It was verified on the identical desktop bundle in Chromium with the keychain and backend simulated.
- Windows: **Deployment pending.** Needs a push to GitHub so Actions builds a new installer, then a manual test on a Windows PC.

## 14. Known issues

| Issue | Severity (0–4) | Status |
|---|---|---|
| Avatar URLs outside the Supabase domain are blocked by the desktop CSP; initials are shown | 1 | Documented, by design |
| The existing add-record form (opened from the first-time state) has no `role="dialog"` and does not close on Escape | 2 | Pre-existing, not changed in this phase |
| At the minimum window size (1024×680) the main button sits near the bottom of the first view | 1 | Accepted; the page scrolls |
| No "professional headline" field; career interest is shown | 1 | Documented |

## 15. Outstanding deployment tasks

1. Commit and push the Phase 03.2 files (and the pending `upload-artifact@v5` workflow change).
2. Let GitHub Actions build a new Windows installer and test it: sign in, see the welcome screen, open the hall, sign out.
3. Still pending from Phase 03.1 (owner approval needed): apply the `installers` bucket migration and deploy the `desktop-download` Edge Function.

## Status summary

| Item | Status |
|---|---|
| Personalised welcome screen | Locally verified |
| Profile integration | Locally verified |
| Achievement counts | Locally verified |
| Recent achievements | Locally verified |
| Hall of Achievement button | Locally verified |
| Empty, incomplete, error, loading, expired states | Locally verified |
| Account isolation | Locally verified |
| Accessibility | Locally verified |
| Typecheck, tests, builds | Completed |
| Real desktop window, signed in | Implemented but not tested |
| Windows installer with Phase 03.2 | Deployment pending |
