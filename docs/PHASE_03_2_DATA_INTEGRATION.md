# Phase 03.2 — Data integration

No database changes. No new tables, columns, migrations, policies or Edge Functions. Existing records are not modified.

## Sources

| Data | Source | Access |
|---|---|---|
| Profile | `public.profiles` via the existing `getProfile(client, userId)` | RLS: owner only |
| Counts and recent records | `public.certificates` via the new `getAchievementSummary(client, userId)` | RLS: owner only, plus an explicit `user_id = <signed-in user>` filter on every query |

The explicit `user_id` filter is defence in depth: if a future policy ever allowed reading other people's public records, the welcome numbers would still count only the signed-in user's.

## Counting rules

All achievements share one table. The group comes from `credential_type`:

| Group | Types |
|---|---|
| Certificates | `certification`, `course_completion`, `bootcamp`, `workshop` |
| Badges | `badge` |
| Credentials | `license`, `diploma`, `other` |

- The groups are a partition of the eight allowed types (enforced by a unit test), so each record is counted once and Certificates + Badges + Credentials = the Vault total.
- Counts are database counts over primary keys, so duplicates cannot occur. The recent list is still de-duplicated by id.
- `category` (subject area) is not used for counting.
- If any count comes back missing or the request fails, the whole summary fails and the screen shows dashes. It never shows a zero it did not read.

## Queries per load

| Query | Rows transferred |
|---|---|
| 3 × `HEAD certificates?user_id=eq.<id>&credential_type=in.(…)` with `count=exact` | none (count header only) |
| 1 × `GET certificates?select=<8 columns>&user_id=eq.<id>&order=created_at.desc&limit=4` | at most 4 |
| 1 × `GET profiles?id=eq.<id>` | 1 |

The full Vault is never loaded on the welcome screen. The four queries run in parallel.

## Caching and refresh

| Query key | Notes |
|---|---|
| `['profile', userId]` | Shows the auth context's copy while loading, only if it belongs to the same user. Invalidated by the Profile page after saving. |
| `['certificates', userId, 'welcome-summary']` | Lives under the existing `['certificates']` prefix, so every add, edit and delete that already invalidates `['certificates']` refreshes the welcome screen too. |

Both follow the app's defaults: 30-second stale time, refetch when the window regains focus or the network returns. A record added or a profile edited on the website appears in an open desktop app the next time its window is focused (after the 30 s stale time).

The main action prefetches `['dashboard-stats', userId]` so the workspace opens with its data ready.

## Account isolation

- Every key includes the user id.
- `UserCacheGuard` (mounted once in `App.tsx`) clears the whole query cache when a signed-in user signs out or a different user signs in. The first sign-in after launch and token refreshes keep the cache.
- The profile placeholder is used only when its id matches the signed-in user, so switching accounts never flashes the previous person's name.
- `localStorage` holds only the theme and the welcome-message index. The session stays in the OS keychain (Phase 03.1).

## Known limitations

- The desktop app's Content Security Policy allows images only from the app itself and the project's Supabase domain. Avatar URLs on other hosts (for example a LinkedIn photo link) are blocked there and the initials are shown instead. Widening the CSP was not done because it would let the app load images from anywhere. A future change could store avatars in Supabase Storage.
- There is no "professional headline" field. `career_interest` is shown instead; adding a column was out of scope and would duplicate it.
- The production database currently holds 0 certificate records, so real accounts will see the first-time state until records are added.
