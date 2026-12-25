-- ============================================================================
-- Phase 03.1: desktop distribution and security hardening (additive only)
-- No existing table, policy or migration is changed. RLS is not weakened.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Private bucket for desktop installers
-- ----------------------------------------------------------------------------
-- Layout: installers/<platform>/<file>, with an optional <file>.sha256 sidecar.
-- No storage policies are created for this bucket on purpose: browser and desktop clients
-- cannot list or read it. Only the desktop-download Edge Function (service role, server-side)
-- reads it, after checking the caller's session, and hands out a 60-second signed URL.
insert into storage.buckets (id, name, public, file_size_limit)
values ('installers', 'installers', false, 314572800) -- 300 MB
on conflict (id) do update set public = false;

-- ----------------------------------------------------------------------------
-- 2. Security advisor fixes
-- ----------------------------------------------------------------------------
-- handle_new_user only runs as the auth.users trigger; it should never be callable over the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Role checks are used by RLS policies for signed-in users only. No policy for the anon role
-- calls them (verified 2026-12-25), so anonymous callers lose nothing.
revoke execute on function public.has_role(uuid, text) from public, anon;
revoke execute on function public.is_moderator_or_admin(uuid) from public, anon;
grant execute on function public.has_role(uuid, text) to authenticated;
grant execute on function public.is_moderator_or_admin(uuid) to authenticated;

-- Pin the search path of the updated_at trigger (only uses now(), from pg_catalog).
alter function public.handle_updated_at() set search_path = '';
