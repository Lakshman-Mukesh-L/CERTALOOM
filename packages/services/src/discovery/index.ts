import type { SupabaseClient } from '@supabase/supabase-js';
import {
  certificationProgrammeSchema,
  classifyCertificationPricing,
  organizationSchema,
  pricingInputSchema,
  type CertificationPricing,
  type CertificationProgramme,
  type CertificationSource,
  type DiscoveryFilters,
  type Organization,
  type PaginatedResult,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';
import { logAuditEvent } from '../certificates/index.js';

const PROGRAMME_SELECT = `
  *,
  organization:organizations(id, name, slug, logo_url, verification_portal_url),
  pricing:certification_pricing(*),
  category:certificate_categories(id, slug, name)
`;

export async function getOrganizations(
  client: SupabaseClient,
  search?: string,
  includeDrafts = false
): Promise<Organization[]> {
  let query = client.from('organizations').select('*').order('name', { ascending: true });

  if (!includeDrafts) {
    query = query.eq('status', 'active');
  }

  if (search && search.trim()) {
    const q = search.trim().replace(/,/g, '');
    query = query.or(`name.ilike.%${q}%,industry.ilike.%${q}%,country.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) throw normalizeError(error, 'Failed to load organizations.');
  return (data ?? []) as Organization[];
}

export async function getOrganizationBySlug(
  client: SupabaseClient,
  slug: string
): Promise<{ organization: Organization | null; programmes: CertificationProgramme[] }> {
  const { data: org, error } = await client
    .from('organizations')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load organization.');
  if (!org) return { organization: null, programmes: [] };

  const { data: programmes, error: progError } = await client
    .from('certification_programmes')
    .select(PROGRAMME_SELECT)
    .eq('organization_id', org.id)
    .eq('publication_status', 'published')
    .order('title', { ascending: true });

  if (progError) throw normalizeError(progError, 'Failed to load organization programmes.');

  return {
    organization: org as Organization,
    programmes: normalizeProgrammes(programmes ?? []),
  };
}

function normalizeProgrammes(rows: unknown[]): CertificationProgramme[] {
  return rows.map((row) => {
    const r = row as Record<string, unknown>;
    const pricingRaw = r.pricing;
    const pricing = Array.isArray(pricingRaw) ? (pricingRaw[0] ?? null) : (pricingRaw ?? null);
    return {
      ...r,
      pricing,
    } as CertificationProgramme;
  });
}

export async function searchCertificationProgrammes(
  client: SupabaseClient,
  filters: DiscoveryFilters = {},
  includeUnpublished = false
): Promise<PaginatedResult<CertificationProgramme>> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('certification_programmes')
    .select(PROGRAMME_SELECT, { count: 'exact' });

  if (!includeUnpublished) {
    query = query.eq('publication_status', 'published');
  }
  if (filters.organizationId) {
    query = query.eq('organization_id', filters.organizationId);
  }
  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }
  if (filters.difficulty) {
    query = query.eq('difficulty', filters.difficulty);
  }
  if (filters.credentialType) {
    query = query.eq('credential_type', filters.credentialType);
  }
  if (filters.examinationRequired !== null && filters.examinationRequired !== undefined) {
    query = query.eq('examination_required', filters.examinationRequired);
  }
  if (filters.maxEstimatedHours && filters.maxEstimatedHours > 0) {
    query = query.lte('estimated_hours', filters.maxEstimatedHours);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().replace(/,/g, '');
    query = query.or(
      `title.ilike.%${q}%,short_description.ilike.%${q}%,description.ilike.%${q}%`
    );
  }

  query = query.order('title', { ascending: true }).range(from, to);

  const { data, error, count } = await query;
  if (error) throw normalizeError(error, 'Failed to search certifications.');

  let items = normalizeProgrammes(data ?? []);

  // Refine client-side only for joined pricing classification if requested
  if (filters.freeOnly) {
    items = items.filter((p) => p.pricing?.pricing_classification === 'completely_free');
  } else if (filters.pricingClassification) {
    items = items.filter(
      (p) => p.pricing?.pricing_classification === filters.pricingClassification
    );
  }

  const total = count ?? items.length;
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getCertificationProgrammeBySlug(
  client: SupabaseClient,
  slug: string
): Promise<CertificationProgramme | null> {
  const { data, error } = await client
    .from('certification_programmes')
    .select(PROGRAMME_SELECT)
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load certification details.');
  if (!data) return null;

  const cert = normalizeProgrammes([data])[0];
  const { data: sources } = await client
    .from('certification_sources')
    .select('*')
    .eq('certification_id', cert.id)
    .order('created_at', { ascending: false });

  cert.sources = (sources ?? []) as CertificationSource[];
  return cert;
}

export async function getCertificationsByIds(
  client: SupabaseClient,
  ids: string[]
): Promise<CertificationProgramme[]> {
  if (ids.length === 0) return [];
  const { data, error } = await client
    .from('certification_programmes')
    .select(PROGRAMME_SELECT)
    .in('id', ids);

  if (error) throw normalizeError(error, 'Failed to load certifications for comparison.');
  return normalizeProgrammes(data ?? []);
}

export async function createOrganization(
  client: SupabaseClient,
  actorUserId: string,
  input: unknown
): Promise<Organization> {
  const parsed = organizationSchema.parse(input);
  const { data, error } = await client
    .from('organizations')
    .insert(parsed)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to create organization.');
  await logAuditEvent(client, actorUserId, 'organization.created', 'organization', data.id, {
    name: parsed.name,
  });
  return data as Organization;
}

export async function createCertificationProgramme(
  client: SupabaseClient,
  actorUserId: string,
  input: unknown
): Promise<CertificationProgramme> {
  const parsed = certificationProgrammeSchema.parse(input);
  const { data, error } = await client
    .from('certification_programmes')
    .insert({
      ...parsed,
      last_verified_at:
        parsed.publication_status === 'published' ? new Date().toISOString() : null,
    })
    .select(PROGRAMME_SELECT)
    .single();

  if (error) throw normalizeError(error, 'Failed to create certification programme.');
  await logAuditEvent(
    client,
    actorUserId,
    'certification_programme.created',
    'certification_programme',
    data.id,
    { title: parsed.title, status: parsed.publication_status }
  );
  return normalizeProgrammes([data])[0];
}

export async function updatePublicationStatus(
  client: SupabaseClient,
  actorUserId: string,
  certificationId: string,
  status: 'draft' | 'published' | 'archived'
): Promise<void> {
  const { error } = await client
    .from('certification_programmes')
    .update({
      publication_status: status,
      ...(status === 'published' ? { last_verified_at: new Date().toISOString() } : {}),
    })
    .eq('id', certificationId);

  if (error) throw normalizeError(error, 'Failed to update publication status.');
  await logAuditEvent(
    client,
    actorUserId,
    'certification_programme.status_updated',
    'certification_programme',
    certificationId,
    { status }
  );
}

export async function upsertCertificationPricing(
  client: SupabaseClient,
  actorUserId: string,
  input: unknown,
  examinationRequired = true
): Promise<CertificationPricing> {
  const parsed = pricingInputSchema.parse(input);
  const classification = classifyCertificationPricing({
    courseFee: parsed.course_fee,
    examFee: parsed.exam_fee,
    certificateFee: parsed.certificate_fee,
    examinationRequired,
    isConditional: parsed.is_conditional,
  });

  const { data, error } = await client
    .from('certification_pricing')
    .upsert(
      {
        certification_id: parsed.certification_id,
        course_fee: parsed.course_fee,
        exam_fee: parsed.exam_fee,
        certificate_fee: parsed.certificate_fee,
        renewal_fee: parsed.renewal_fee ?? null,
        currency: parsed.currency.toUpperCase(),
        pricing_classification: classification,
        pricing_notes: parsed.pricing_notes ?? null,
        source_url: parsed.source_url ?? null,
        source_title: parsed.source_title ?? null,
        verification_status: parsed.verification_status,
        verified_at: new Date().toISOString(),
      },
      { onConflict: 'certification_id' }
    )
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to save certification pricing.');
  await logAuditEvent(
    client,
    actorUserId,
    'certification_pricing.updated',
    'certification_programme',
    parsed.certification_id,
    { classification }
  );
  return data as CertificationPricing;
}

export async function addCertificationSource(
  client: SupabaseClient,
  actorUserId: string,
  input: {
    certification_id: string;
    source_url: string;
    source_title: string;
    source_type?: CertificationSource['source_type'];
    evidence_notes?: string | null;
  }
): Promise<CertificationSource> {
  const { data, error } = await client
    .from('certification_sources')
    .insert({
      ...input,
      source_type: input.source_type ?? 'official_page',
      checked_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to add source evidence.');
  await logAuditEvent(
    client,
    actorUserId,
    'certification_source.added',
    'certification_programme',
    input.certification_id,
    { source_title: input.source_title }
  );
  return data as CertificationSource;
}
