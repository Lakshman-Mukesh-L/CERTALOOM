-- CERTIFY Phase 01 — Initial Schema, Indexes, Triggers & RLS
-- Target: Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Helper trigger for updated_at
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 2. certificate_categories
-- ============================================================================
create table if not exists public.certificate_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.certificate_categories enable row level security;

-- thunkle-check-ignore rls-policy-always-true: reason
create policy "Categories are readable by authenticated and anonymous users"
  on public.certificate_categories
  for select
  using (true);

-- ============================================================================
-- 3. profiles (1:1 with auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or char_length(username) between 3 and 40),
  full_name text,
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 500),
  career_interest text check (career_interest is null or char_length(career_interest) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 4. user_preferences (1:1 with auth.users)
-- ============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  notifications_enabled boolean not null default true,
  expiry_reminders_enabled boolean not null default true,
  default_visibility text not null default 'private' check (default_visibility in ('private', 'public')),
  preferred_language text not null default 'en',
  dashboard_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.handle_updated_at();

alter table public.user_preferences enable row level security;

create policy "Users can view their own preferences"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own preferences"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own preferences"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 5. certificates (1:N with auth.users)
-- ============================================================================
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  issuer text not null check (char_length(issuer) between 2 and 160),
  description text check (description is null or char_length(description) <= 2000),
  category text not null default 'Other',
  credential_type text not null default 'certification' check (
    credential_type in ('certification', 'course_completion', 'badge', 'license', 'diploma', 'bootcamp', 'workshop', 'other')
  ),
  credential_id text check (credential_id is null or char_length(credential_id) <= 120),
  issue_date date,
  expiry_date date,
  credential_url text check (credential_url is null or credential_url ~ '^https?://'),
  file_path text,
  file_type text check (file_type is null or file_type in ('PDF', 'PNG', 'JPG')),
  file_name text,
  file_size_bytes bigint check (file_size_bytes is null or (file_size_bytes > 0 and file_size_bytes <= 10485760)),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'pending', 'verified', 'rejected')
  ),
  metadata_source text not null default 'manual' check (metadata_source in ('manual', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint certificates_dates_valid check (
    issue_date is null or expiry_date is null or expiry_date >= issue_date
  )
);

create index if not exists idx_certificates_user_id on public.certificates (user_id);
create index if not exists idx_certificates_title on public.certificates (lower(title));
create index if not exists idx_certificates_issuer on public.certificates (lower(issuer));
create index if not exists idx_certificates_category on public.certificates (category);
create index if not exists idx_certificates_issue_date on public.certificates (issue_date desc);
create index if not exists idx_certificates_created_at on public.certificates (created_at desc);

create trigger certificates_updated_at
  before update on public.certificates
  for each row execute function public.handle_updated_at();

alter table public.certificates enable row level security;

create policy "Users can view their own certificates"
  on public.certificates
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own certificates"
  on public.certificates
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own certificates"
  on public.certificates
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own certificates"
  on public.certificates
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 6. audit_logs (never store passwords, tokens, or secrets)
-- ============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (char_length(action) <= 100),
  resource_type text not null check (char_length(resource_type) <= 60),
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_user_id on public.audit_logs (user_id, created_at desc);

alter table public.audit_logs enable row level security;

create policy "Users can view their own audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own audit logs"
  on public.audit_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ============================================================================
-- 7. Auto-create profile & preferences on signup
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
