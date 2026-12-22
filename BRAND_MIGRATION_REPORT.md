# CERTIFY → CERTALOOM Brand Migration Report

**Date:** 2026-12-22  
**Old Identity:** CERTIFY  
**New Identity:** CERTALOOM  
**Tagline:** Credentials. Connected.  
**Migration Scope:** Product branding, internal workspace package identifiers, design tokens, desktop metadata, and documentation (no database, business logic, or Phase 02 changes).

---

## 1. Pre-Migration Git & Audit Status

- Branch: `main` (clean working tree, up to date with `origin/main` before edits)
- Audit searched all source, config, test, Supabase, and documentation files for `CERTIFY`, `Certify`, `certify`, and `@certify` (excluding `node_modules`, `dist`, `.git`).

---

## 2. Files Modified & Added

### Added
- `apps/web/public/favicon.svg` — temporary minimal geometric SVG favicon (`#172B4D` deep navy / `#6C91B5` slate accent)
- `BRAND_MIGRATION_REPORT.md` — this migration report

### Renamed Files
- None. All file paths, routes, and migration filenames were intentionally preserved to avoid unnecessary churn and protect migration history.

### Modified — Workspace & Test Configuration
- `package.json` — `name`: `certify` → `certaloom`; description & workspace scripts updated to `@certaloom/*`
- `package-lock.json` — refreshed via `npm install` (`added 5 packages, removed 5 packages` for workspace symlinks)
- `vitest.config.mts` — aliases updated (`@certify/shared` → `@certaloom/shared`, `@certify/services` → `@certaloom/services`)

### Modified — Packages
- `packages/shared/package.json` — `@certify/shared` → `@certaloom/shared`
- `packages/services/package.json` — `@certify/services` → `@certaloom/services`, dependency updated to `@certaloom/shared`
- `packages/services/src/client.ts` — import updated; `createCertifyClient` → `createCertaloomClient`
- `packages/services/src/ai/index.ts` — import updated to `@certaloom/shared`
- `packages/services/src/auth/index.ts` — import updated to `@certaloom/shared`
- `packages/services/src/certificates/index.ts` — import updated; warning log prefixes `[CERTIFY]` → `[CERTALOOM]`
- `packages/services/src/profiles/index.ts` — import updated to `@certaloom/shared`
- `packages/services/src/storage/index.ts` — import updated to `@certaloom/shared`
- `packages/ui/package.json` — `@certify/ui` → `@certaloom/ui`
- `packages/ui/src/components/Button.tsx` — primary button switched to deep-navy `#172B4D` / steel `#315B85`
- `packages/ui/src/components/Badge.tsx` — `info` badge updated to brand palette
- `packages/ui/src/components/Input.tsx` — focus rings updated to `#315B85` / `#6C91B5`

### Modified — Web Application (`apps/web`)
- `apps/web/package.json` — `@certify/web` → `@certaloom/web`, internal deps updated to `@certaloom/*`
- `apps/web/index.html` — title (`CERTALOOM — Credentials. Connected.`), meta description, Open Graph tags, `theme-color` (`#172B4D`), favicon link
- `apps/web/src/styles/index.css` — centralized CSS brand tokens (`--brand-primary`, `--brand-secondary`, `--brand-accent`, `--brand-surface`, `--brand-text`, plus dark theme overrides)
- `apps/web/tailwind.config.js` — Tailwind `brand.*` color tokens added
- `apps/web/src/lib/supabase.ts` — import updated to `@certaloom/services`
- `apps/web/src/hooks/useAuth.tsx` — imports updated to `@certaloom/*`
- `apps/web/src/hooks/useTheme.tsx` — import updated; `localStorage` key `certify-theme` → `certaloom-theme`
- `apps/web/src/components/ProtectedRoute.tsx` — loading label updated to `Loading your CERTALOOM vault...`, spinner color updated
- `apps/web/src/components/CertificateFormModal.tsx` — imports updated to `@certaloom/*`
- `apps/web/src/layouts/AppLayout.tsx` — sidebar wordmark & header updated to `CERTALOOM` / `CERTALOOM Workspace`
- `apps/web/src/pages/LandingPage.tsx` — wordmark, tagline pill (`Credentials. Connected.`), hero copy, footer, brand colors updated
- `apps/web/src/pages/AuthPages.tsx` — brand wordmark & tagline, `New to CERTALOOM?`, imports updated
- `apps/web/src/pages/DashboardPage.tsx` — imports updated; Recharts bar & stat card accent updated to `#315B85` / `#172B4D`
- `apps/web/src/pages/VaultPage.tsx` — imports updated to `@certaloom/*`
- `apps/web/src/pages/CertificateDetailPage.tsx` — imports updated to `@certaloom/*`
- `apps/web/src/pages/ProfilePage.tsx` — imports updated to `@certaloom/*`
- `apps/web/src/pages/SettingsPage.tsx` — imports updated; JSON export filename `certify-export-*.json` → `certaloom-export-*.json`

### Modified — Desktop Shell (`apps/desktop`)
- `apps/desktop/package.json` — `@certify/desktop` → `@certaloom/desktop`, description updated
- `apps/desktop/src-tauri/tauri.conf.json` — `productName`: `CERTALOOM`, `identifier`: `com.certaloom.vault`, window title: `CERTALOOM — Credentials. Connected.`, workspace commands updated to `@certaloom/web`
- `apps/desktop/src-tauri/Cargo.toml` — `name`: `certaloom-desktop`, `lib.name`: `certaloom_desktop_lib`, description updated
- `apps/desktop/src-tauri/src/main.rs` — panic message updated to `CERTALOOM`

### Modified — Tests & Supabase Function Comment
- `tests/unit/validation.test.ts` — imports updated to `@certaloom/shared`, `@certaloom/services`
- `tests/integration/services.test.ts` — imports updated to `@certaloom/services`
- `supabase/functions/extract-certificate/index.ts` — top header comment updated to `CERTALOOM`

### Modified — Documentation
- `README.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/TESTING.md` — product/package names updated with explicit migration notes

---

## 3. References Intentionally Retained

| Location | Reason Retained |
|---|---|
| `packages/services/src/ai/index.ts:108` (`this is to certify that`) | English verb used to parse real certificate text; changing it would break extraction |
| `supabase/migrations/20261222000001_initial_schema.sql` (line 1 comment) | Existing migration file left untouched to preserve checksum/history; zero schema changes |
| `supabase/migrations/20261222000002_storage_policies.sql` (line 1 comment) | Existing migration file left untouched to preserve checksum/history; storage bucket `certificates` and RLS unchanged |
| `supabase/seed/001_categories.sql` (line 1 comment) | Existing seed file left untouched |
| `README.md`, `docs/*.md` migration notes | Historical record documenting the CERTIFY → CERTALOOM transition |

No unresolved `@certify/*` imports or unintended `CERTIFY` UI references remain.

---

## 4. Database & Supabase Safety Confirmation

- Supabase project ref (`secdqrqshfjfadtutafm`) **unchanged**.
- Database tables, columns, indexes, triggers, foreign keys, and RLS policies **unchanged**.
- Storage bucket name (`certificates`) and folder isolation policies **unchanged**.
- No destructive migrations created. No secrets modified or exposed.

---

## 5. Verification & Regression Test Results

| Command | Result | Details |
|---|---|---|
| `npm install` | **PASS** | `added 5 packages, removed 5 packages, and audited 240 packages in 2s` |
| `npm run typecheck` | **PASS** | Zero errors across `@certaloom/shared`, `@certaloom/services`, `@certaloom/ui`, `@certaloom/web` |
| `npm test` | **PASS** | **2 / 2 test files, 14 / 14 tests passed** (965ms) |
| `npm run build` | **PASS** | Vite production build succeeded in 5.45s (chunked vendor bundles, all under 500 kB) |
| Residual `certify` grep | **PASS** | Only intentional migration notes, SQL header comments, and regex verb remain |

**Not executed in this environment (cannot be claimed):**
- Live Supabase remote migration/RLS multi-account testing
- Native Tauri 2 desktop compilation (`rustc`/`cargo` not installed locally)

---

## 6. Outstanding Items & Manual Steps

1. Review the temporary geometric favicon (`apps/web/public/favicon.svg`) and text-based `CERTALOOM` wordmark; replace with finalized logo assets and Tauri `.ico`/`.icns` icon bundle when approved.
2. Note for existing browser sessions: theme preference key changed from `certify-theme` to `certaloom-theme`, so returning users will revert to system default once until re-selected.
3. Commit and push the migration changes to `https://github.com/Lakshman-Mukesh-L/CERTALOOM.git` after review.
4. Phase 02 has **not** been started.
