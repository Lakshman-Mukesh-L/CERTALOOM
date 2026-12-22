# Database Schema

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
