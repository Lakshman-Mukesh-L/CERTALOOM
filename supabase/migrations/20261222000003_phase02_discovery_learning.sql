-- CERTALOOM Phase 02 — Certification Discovery, Organizations, Pricing,
-- Learning Management, Submissions, and Role-Based Moderation
-- Forward-only migration (does NOT modify Phase 01 tables or policies).

create extension if not exists "pg_trgm";

-- ============================================================================
-- 1. Trusted Role Management (never store roles on client-editable profiles)
-- ============================================================================
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'moderator', 'admin')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  );
$$;

create or replace function public.is_moderator_or_admin(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role in ('moderator', 'admin')
  );
$$;

create policy "Users can view their own roles"
  on public.user_roles
  for select
  to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

create policy "Only admins can manage roles"
  on public.user_roles
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- 2. Organizations / Issuers Directory
-- ============================================================================
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 160),
  normalized_name text generated always as (lower(regexp_replace(trim(name), '\s+', ' ', 'g'))) stored,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text,
  website_url text check (website_url is null or website_url ~ '^https?://'),
  logo_url text check (logo_url is null or logo_url ~ '^https?://'),
  country text,
  industry text,
  certification_portal_url text check (certification_portal_url is null or certification_portal_url ~ '^https?://'),
  verification_portal_url text check (verification_portal_url is null or verification_portal_url ~ '^https?://'),
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (normalized_name)
);

create index if not exists idx_organizations_name_trgm on public.organizations using gin (name gin_trgm_ops);
create index if not exists idx_organizations_status on public.organizations (status);

create trigger organizations_updated_at
  before update on public.organizations
  for each row execute function public.handle_updated_at();

alter table public.organizations enable row level security;

create policy "Active organizations are readable publicly"
  on public.organizations
  for select
  using (status = 'active' or public.is_moderator_or_admin(auth.uid()));

create policy "Moderators and admins can manage organizations"
  on public.organizations
  for all
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));

-- ============================================================================
-- 3. Certification Programmes Directory
-- ============================================================================
create table if not exists public.certification_programmes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  category_id uuid references public.certificate_categories(id) on delete set null,
  title text not null check (char_length(trim(title)) >= 2 and char_length(title) <= 220),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  short_description text,
  description text,
  subcategory text,
  credential_type text not null default 'certification' check (
    credential_type in ('certification', 'course_completion', 'badge', 'license', 'diploma', 'bootcamp', 'workshop', 'other')
  ),
  difficulty text not null default 'intermediate' check (
    difficulty in ('beginner', 'intermediate', 'advanced', 'expert')
  ),
  eligibility text,
  prerequisites text[] not null default '{}',
  skills text[] not null default '{}',
  estimated_duration text,
  estimated_hours integer check (estimated_hours is null or estimated_hours > 0),
  course_available boolean not null default true,
  examination_required boolean not null default true,
  examination_details text,
  validity_period text,
  renewal_information text,
  official_url text check (official_url is null or official_url ~ '^https?://'),
  exam_url text check (exam_url is null or exam_url ~ '^https?://'),
  credential_info_url text check (credential_info_url is null or credential_info_url ~ '^https?://'),
  verification_state text not null default 'information_sourced' check (
    verification_state in (
      'information_sourced',
      'information_reviewed',
      'official_link_available',
      'officially_verified'
    )
  ),
  publication_status text not null default 'draft' check (
    publication_status in ('draft', 'published', 'archived')
  ),
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cert_prog_org on public.certification_programmes (organization_id);
create index if not exists idx_cert_prog_cat on public.certification_programmes (category_id);
create index if not exists idx_cert_prog_status on public.certification_programmes (publication_status);
create index if not exists idx_cert_prog_difficulty on public.certification_programmes (difficulty);
create index if not exists idx_cert_prog_title_trgm on public.certification_programmes using gin (title gin_trgm_ops);
create index if not exists idx_cert_prog_skills_gin on public.certification_programmes using gin (skills);

create trigger certification_programmes_updated_at
  before update on public.certification_programmes
  for each row execute function public.handle_updated_at();

alter table public.certification_programmes enable row level security;

create policy "Published certifications are readable publicly"
  on public.certification_programmes
  for select
  using (publication_status = 'published' or public.is_moderator_or_admin(auth.uid()));

create policy "Moderators and admins can insert certifications"
  on public.certification_programmes
  for insert
  to authenticated
  with check (public.is_moderator_or_admin(auth.uid()));

create policy "Moderators and admins can update certifications"
  on public.certification_programmes
  for update
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));

create policy "Admins can delete certifications"
  on public.certification_programmes
  for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- 4. Certification Pricing (NULL = unknown, NEVER 0)
-- ============================================================================
create table if not exists public.certification_pricing (
  id uuid primary key default gen_random_uuid(),
  certification_id uuid not null unique references public.certification_programmes(id) on delete cascade,
  course_fee numeric(12, 2) check (course_fee is null or course_fee >= 0),
  exam_fee numeric(12, 2) check (exam_fee is null or exam_fee >= 0),
  certificate_fee numeric(12, 2) check (certificate_fee is null or certificate_fee >= 0),
  renewal_fee numeric(12, 2) check (renewal_fee is null or renewal_fee >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  pricing_classification text not null default 'pricing_unknown' check (
    pricing_classification in (
      'completely_free',
      'free_course_paid_exam',
      'free_course_paid_certificate',
      'paid_certification',
      'partially_free_conditional',
      'pricing_unknown'
    )
  ),
  pricing_notes text,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  source_title text,
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'sourced', 'reviewed', 'verified')
  ),
  valid_from date,
  valid_until date,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pricing_dates_valid check (valid_from is null or valid_until is null or valid_until >= valid_from),
  constraint completely_free_requires_known_zero check (
    pricing_classification <> 'completely_free'
    or (
      course_fee = 0
      and exam_fee = 0
      and certificate_fee = 0
    )
  )
);

create index if not exists idx_cert_pricing_class on public.certification_pricing (pricing_classification);

create trigger certification_pricing_updated_at
  before update on public.certification_pricing
  for each row execute function public.handle_updated_at();

alter table public.certification_pricing enable row level security;

create policy "Pricing for published certifications is readable publicly"
  on public.certification_pricing
  for select
  using (
    exists (
      select 1 from public.certification_programmes p
      where p.id = certification_id
        and (p.publication_status = 'published' or public.is_moderator_or_admin(auth.uid()))
    )
  );

create policy "Moderators and admins can manage pricing"
  on public.certification_pricing
  for all
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));

-- ============================================================================
-- 5. Certification Official Sources & Evidence
-- ============================================================================
create table if not exists public.certification_sources (
  id uuid primary key default gen_random_uuid(),
  certification_id uuid not null references public.certification_programmes(id) on delete cascade,
  source_url text not null check (source_url ~ '^https?://'),
  source_title text not null,
  source_type text not null default 'official_page' check (
    source_type in ('official_page', 'exam_guide', 'pricing_page', 'verification_portal', 'policy', 'other')
  ),
  evidence_notes text,
  checked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_cert_sources_cert on public.certification_sources (certification_id);

alter table public.certification_sources enable row level security;

create policy "Sources for published certifications are readable publicly"
  on public.certification_sources
  for select
  using (
    exists (
      select 1 from public.certification_programmes p
      where p.id = certification_id
        and (p.publication_status = 'published' or public.is_moderator_or_admin(auth.uid()))
    )
  );

create policy "Moderators and admins can manage sources"
  on public.certification_sources
  for all
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));

-- ============================================================================
-- 6. User Saved Certifications (Private)
-- ============================================================================
create table if not exists public.user_saved_certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  certification_id uuid not null references public.certification_programmes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, certification_id)
);

create index if not exists idx_saved_certs_user on public.user_saved_certifications (user_id);

alter table public.user_saved_certifications enable row level security;

create policy "Users manage only their own saved certifications"
  on public.user_saved_certifications
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 7. User Learning Plans (Private)
-- ============================================================================
create table if not exists public.user_learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  certification_id uuid not null references public.certification_programmes(id) on delete cascade,
  status text not null default 'interested' check (
    status in ('interested', 'planned', 'in_progress', 'exam_scheduled', 'completed', 'paused', 'abandoned')
  ),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  target_date date,
  exam_date date,
  completion_date date,
  progress integer not null default 0 check (progress between 0 and 100),
  personal_notes text check (personal_notes is null or char_length(personal_notes) <= 4000),
  linked_certificate_id uuid references public.certificates(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, certification_id)
);

create index if not exists idx_learning_plans_user on public.user_learning_plans (user_id, status);
create index if not exists idx_learning_plans_exam on public.user_learning_plans (exam_date);

create trigger user_learning_plans_updated_at
  before update on public.user_learning_plans
  for each row execute function public.handle_updated_at();

alter table public.user_learning_plans enable row level security;

create policy "Users manage only their own learning plans"
  on public.user_learning_plans
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 8. User Skill Profiles (Private)
-- ============================================================================
create table if not exists public.user_skill_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null check (char_length(trim(skill_name)) >= 1 and char_length(skill_name) <= 100),
  normalized_skill text generated always as (lower(trim(skill_name))) stored,
  proficiency_level text not null default 'intermediate' check (
    proficiency_level in ('beginner', 'intermediate', 'advanced', 'expert')
  ),
  source text not null default 'user_declared' check (source in ('user_declared', 'ai_inferred')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_skill)
);

create index if not exists idx_user_skills_user on public.user_skill_profiles (user_id);

create trigger user_skill_profiles_updated_at
  before update on public.user_skill_profiles
  for each row execute function public.handle_updated_at();

alter table public.user_skill_profiles enable row level security;

create policy "Users manage only their own skills"
  on public.user_skill_profiles
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 9. Community Certification Submissions & Moderation Queue
-- ============================================================================
create table if not exists public.certification_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references auth.users(id) on delete cascade,
  organization_name text not null check (char_length(trim(organization_name)) >= 2 and char_length(organization_name) <= 160),
  certification_title text not null check (char_length(trim(certification_title)) >= 2 and char_length(certification_title) <= 220),
  official_url text not null check (official_url ~ '^https?://'),
  supporting_information text check (supporting_information is null or char_length(supporting_information) <= 3000),
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_cert_submissions_status on public.certification_submissions (review_status, created_at desc);
create index if not exists idx_cert_submissions_user on public.certification_submissions (submitted_by);

alter table public.certification_submissions enable row level security;

create policy "Users can view their own submissions; moderators view all"
  on public.certification_submissions
  for select
  to authenticated
  using (auth.uid() = submitted_by or public.is_moderator_or_admin(auth.uid()));

create policy "Authenticated users can create submissions"
  on public.certification_submissions
  for insert
  to authenticated
  with check (auth.uid() = submitted_by and review_status = 'pending');

create policy "Moderators and admins can review submissions"
  on public.certification_submissions
  for update
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));
