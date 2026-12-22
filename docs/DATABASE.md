# Database Schema

> **Migration note:** During the CERTIFY → CERTALOOM rebrand, no database tables, columns, storage buckets, RLS policies, or migration files were renamed or modified. All existing identifiers and Supabase project references remain intact.

Defined in `supabase/migrations/20261222000001_initial_schema.sql`.

| Table | Purpose | RLS |
|---|---|---|
| `certificate_categories` | Shared reusable categories seeded from `supabase/seed/001_categories.sql` | Public SELECT |
| `profiles` | 1:1 user profile extending `auth.users` | Owner SELECT/INSERT/UPDATE (`auth.uid() = id`) |
| `user_preferences` | Per-user theme, notifications, default visibility | Owner SELECT/INSERT/UPDATE (`auth.uid() = user_id`) |
| `certificates` | Certificate metadata owned by a user | Owner SELECT/INSERT/UPDATE/DELETE (`auth.uid() = user_id`) |
| `audit_logs` | Important account & certificate events (no secrets/tokens) | Owner SELECT/INSERT (`auth.uid() = user_id`) |

A `handle_new_user()` trigger automatically creates `profiles` and `user_preferences` rows on signup.
Indexes cover `user_id`, `lower(title)`, `lower(issuer)`, `category`, `issue_date`, and `created_at`.

## Phase 02 Extension (`20261222000003_phase02_discovery_learning.sql`)

Forward-only migration adding:
- `user_roles` (trusted server-side roles: `user`, `moderator`, `admin`) + `has_role()` / `is_moderator_or_admin()` helpers
- `organizations` (normalized unique name, public read when `active`)
- `certification_programmes` (trigram/GIN search indexes, public read only when `published`)
- `certification_pricing` (nullable fees where `NULL` = unknown; check constraint prevents marking `completely_free` unless all fees are known `0`)
- `certification_sources` (official evidence links and check dates)
- `user_saved_certifications`, `user_learning_plans` (links optionally to `certificates.id` with no duplicate creation), `user_skill_profiles` (strictly owner-scoped RLS)
- `certification_submissions` (community suggestion & moderation queue)

## Phase 03 Extension (`20261222000004_phase03_verification_trust.sql`)

Forward-only migration adding:
- `credential_verification_requests` (partial unique index prevents duplicate active requests per `certificate_id`; CHECK constraint for 8 statuses)
- `credential_evidence` (owner & authorized reviewer RLS; scoped storage `SELECT` policy on `certificates` bucket strictly for submitted evidence files)
- `issuer_verification_methods` (extends `organizations` with trust state & supported methods)
- `credential_verification_reviews` (append-only internal reviewer decisions)
- `credential_verification_events` (immutable status transition timeline)
- `public_credential_showcase` (explicit opt-in public summary; NEVER exposes evidence files or internal notes)
