-- CERTALOOM Phase 03 — Credential Verification & Trust Infrastructure
-- Forward-only migration. Does NOT modify Phase 01 or Phase 02 migrations.
-- Rollback consideration: drop tables in reverse dependency order and remove
-- the scoped storage read policy below.

-- ============================================================================
-- 1. credential_verification_requests
-- ============================================================================
create table if not exists public.credential_verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  certificate_id uuid references public.certificates(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  issuer_name text not null check (char_length(trim(issuer_name)) >= 2 and char_length(issuer_name) <= 160),
  credential_title text not null check (char_length(trim(credential_title)) >= 2 and char_length(credential_title) <= 220),
  issue_date date,
  credential_reference_id text check (credential_reference_id is null or char_length(credential_reference_id) <= 120),
  issuer_verification_url text check (issuer_verification_url is null or issuer_verification_url ~ '^https?://'),
  status text not null default 'pending' check (
    status in (
      'not_submitted',
      'pending',
      'under_review',
      'needs_information',
      'verified',
      'rejected',
      'expired',
      'unable_to_verify'
    )
  ),
  verification_method text not null default 'human_review' check (
    verification_method in ('human_review', 'automated_check', 'issuer_link_check', 'unavailable')
  ),
  decision_reason text check (decision_reason is null or char_length(decision_reason) <= 2000),
  reviewer_feedback text check (reviewer_feedback is null or char_length(reviewer_feedback) <= 2000),
  verified_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent duplicate active verification requests for the same Vault certificate
create unique index if not exists idx_verification_active_cert_unique
  on public.credential_verification_requests (certificate_id)
  where certificate_id is not null
    and status in ('pending', 'under_review', 'needs_information');

create index if not exists idx_verification_req_user on public.credential_verification_requests (user_id, created_at desc);
create index if not exists idx_verification_req_status on public.credential_verification_requests (status, submitted_at asc);

create trigger credential_verification_requests_updated_at
  before update on public.credential_verification_requests
  for each row execute function public.handle_updated_at();

alter table public.credential_verification_requests enable row level security;

create policy "Owners and reviewers can view verification requests"
  on public.credential_verification_requests
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator_or_admin(auth.uid()));

create policy "Authenticated users can submit their own verification requests"
  on public.credential_verification_requests
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and verified_at is null
  );

create policy "Owners can update only needs_information requests; reviewers can update all"
  on public.credential_verification_requests
  for update
  to authenticated
  using (
    public.is_moderator_or_admin(auth.uid())
    or (auth.uid() = user_id and status = 'needs_information')
  )
  with check (
    public.is_moderator_or_admin(auth.uid())
    or (auth.uid() = user_id and status in ('pending', 'needs_information') and verified_at is null)
  );

-- ============================================================================
-- 2. credential_evidence (private, scoped to owner & authorized reviewers)
-- ============================================================================
create table if not exists public.credential_evidence (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.credential_verification_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  evidence_type text not null check (
    evidence_type in ('certificate_file', 'issuer_link', 'transcript', 'badge_record', 'supporting_document')
  ),
  file_path text,
  file_name text,
  file_type text check (file_type is null or file_type in ('PDF', 'PNG', 'JPG')),
  file_size_bytes bigint check (file_size_bytes is null or (file_size_bytes > 0 and file_size_bytes <= 10485760)),
  source_url text check (source_url is null or source_url ~ '^https?://'),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  constraint evidence_has_file_or_url check (file_path is not null or source_url is not null)
);

create index if not exists idx_evidence_request on public.credential_evidence (request_id);
create index if not exists idx_evidence_user on public.credential_evidence (user_id);

alter table public.credential_evidence enable row level security;

create policy "Owners and authorized reviewers can view evidence"
  on public.credential_evidence
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator_or_admin(auth.uid()));

create policy "Owners can attach evidence to their own requests"
  on public.credential_evidence
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners can remove their own evidence while request is active"
  on public.credential_evidence
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.credential_verification_requests r
      where r.id = request_id
        and r.status in ('pending', 'needs_information')
    )
  );

-- Scoped reviewer read access in private `certificates` storage bucket ONLY for submitted evidence
create policy "Authorized reviewers can read submitted verification evidence files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'certificates'
    and public.is_moderator_or_admin(auth.uid())
    and exists (
      select 1
      from public.credential_evidence e
      where e.file_path = storage.objects.name
    )
  );

-- ============================================================================
-- 3. issuer_verification_methods (extends organizations without altering Phase 02)
-- ============================================================================
create table if not exists public.issuer_verification_methods (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  supported_methods text[] not null default '{}',
  trust_state text not null default 'information_sourced' check (
    trust_state in ('information_sourced', 'information_reviewed', 'official_link_available', 'verification_unavailable')
  ),
  source_references text[] not null default '{}',
  notes text,
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger issuer_verification_methods_updated_at
  before update on public.issuer_verification_methods
  for each row execute function public.handle_updated_at();

alter table public.issuer_verification_methods enable row level security;

create policy "Issuer trust profiles are readable publicly for active orgs"
  on public.issuer_verification_methods
  for select
  using (
    exists (
      select 1 from public.organizations o
      where o.id = organization_id
        and (o.status = 'active' or public.is_moderator_or_admin(auth.uid()))
    )
  );

create policy "Moderators and admins can manage issuer verification methods"
  on public.issuer_verification_methods
  for all
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (public.is_moderator_or_admin(auth.uid()));

-- ============================================================================
-- 4. credential_verification_reviews (append-only reviewer decisions)
-- ============================================================================
create table if not exists public.credential_verification_reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.credential_verification_requests(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (
    decision in ('under_review', 'needs_information', 'verified', 'rejected', 'expired', 'unable_to_verify')
  ),
  reason text not null check (char_length(trim(reason)) >= 3 and char_length(reason) <= 2000),
  internal_notes text check (internal_notes is null or char_length(internal_notes) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_verification_reviews_req on public.credential_verification_reviews (request_id, created_at desc);

alter table public.credential_verification_reviews enable row level security;

create policy "Only authorized reviewers can view internal reviews"
  on public.credential_verification_reviews
  for select
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()));

create policy "Only authorized reviewers can record reviews"
  on public.credential_verification_reviews
  for insert
  to authenticated
  with check (
    auth.uid() = reviewer_id
    and public.is_moderator_or_admin(auth.uid())
  );

-- ============================================================================
-- 5. credential_verification_events (immutable audit timeline)
-- ============================================================================
create table if not exists public.credential_verification_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.credential_verification_requests(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_type text not null check (actor_type in ('user', 'reviewer', 'system_check')),
  from_status text,
  to_status text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_verification_events_req on public.credential_verification_events (request_id, created_at desc);

alter table public.credential_verification_events enable row level security;

create policy "Owners and reviewers can view verification history"
  on public.credential_verification_events
  for select
  to authenticated
  using (
    public.is_moderator_or_admin(auth.uid())
    or exists (
      select 1 from public.credential_verification_requests r
      where r.id = request_id and r.user_id = auth.uid()
    )
  );

create policy "Actors can append verification events"
  on public.credential_verification_events
  for insert
  to authenticated
  with check (
    (actor_type = 'reviewer' and auth.uid() = actor_id and public.is_moderator_or_admin(auth.uid()))
    or (
      actor_type = 'user'
      and auth.uid() = actor_id
      and exists (
        select 1 from public.credential_verification_requests r
        where r.id = request_id and r.user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- 6. public_credential_showcase (explicit opt-in, ZERO evidence/notes exposed)
-- ============================================================================
create table if not exists public.public_credential_showcase (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  certificate_id uuid not null unique references public.certificates(id) on delete cascade,
  public_slug text not null unique check (public_slug ~ '^[a-z0-9-]+$'),
  credential_title text not null,
  issuer_name text not null,
  issue_date date,
  verification_status text not null default 'not_submitted' check (
    verification_status in (
      'not_submitted',
      'pending',
      'under_review',
      'needs_information',
      'verified',
      'rejected',
      'expired',
      'unable_to_verify'
    )
  ),
  verified_at timestamptz,
  issuer_verification_url text check (issuer_verification_url is null or issuer_verification_url ~ '^https?://'),
  is_visible boolean not null default true,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_showcase_user on public.public_credential_showcase (user_id);
create index if not exists idx_showcase_visible on public.public_credential_showcase (is_visible, published_at desc);

create trigger public_credential_showcase_updated_at
  before update on public.public_credential_showcase
  for each row execute function public.handle_updated_at();

alter table public.public_credential_showcase enable row level security;

create policy "Public can read only explicitly visible showcase entries"
  on public.public_credential_showcase
  for select
  using (is_visible = true or auth.uid() = user_id);

create policy "Owners manage their own showcase entries"
  on public.public_credential_showcase
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
