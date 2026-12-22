import type { SupabaseClient } from '@supabase/supabase-js';
import {
  certificateInputSchema,
  certificateUpdateSchema,
  isExpiringWithinDays,
  type AuditLog,
  type Certificate,
  type CertificateCategory,
  type CertificateFilters,
  type CertificateInput,
  type CertificateUpdateInput,
  type DashboardStats,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';
import { deleteCertificateFile } from '../storage/index.js';

export async function logAuditEvent(
  client: SupabaseClient,
  userId: string,
  action: string,
  resourceType: string,
  resourceId: string | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  // Never store secrets or tokens in audit logs
  const safeMetadata = { ...metadata };
  delete safeMetadata.password;
  delete safeMetadata.token;
  delete safeMetadata.access_token;
  delete safeMetadata.refresh_token;

  const { error } = await client.from('audit_logs').insert({
    user_id: userId,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    metadata: safeMetadata,
  });

  if (error) {
    // Non-fatal: audit log write failure shouldn't crash primary operation
    console.warn('[CERTALOOM] Failed to record audit event:', error.message);
  }
}

export async function getCertificateCategories(
  client: SupabaseClient
): Promise<CertificateCategory[]> {
  const { data, error } = await client
    .from('certificate_categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw normalizeError(error, 'Failed to load certificate categories.');
  return (data ?? []) as CertificateCategory[];
}

export async function createCertificate(
  client: SupabaseClient,
  userId: string,
  input: CertificateInput & {
    id?: string;
    file_path?: string | null;
    file_type?: Certificate['file_type'];
    file_name?: string | null;
    file_size_bytes?: number | null;
  }
): Promise<Certificate> {
  const parsed = certificateInputSchema.parse(input);

  const payload = {
    ...(input.id ? { id: input.id } : {}),
    user_id: userId,
    ...parsed,
    file_path: input.file_path ?? null,
    file_type: input.file_type ?? null,
    file_name: input.file_name ?? null,
    file_size_bytes: input.file_size_bytes ?? null,
  };

  const { data, error } = await client
    .from('certificates')
    .insert(payload)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to create certificate.');

  const cert = data as Certificate;
  await logAuditEvent(client, userId, 'certificate.created', 'certificate', cert.id, {
    title: cert.title,
    issuer: cert.issuer,
    category: cert.category,
  });

  return cert;
}

export async function getCertificates(
  client: SupabaseClient,
  filters: CertificateFilters = {}
): Promise<Certificate[]> {
  let query = client.from('certificates').select('*');

  if (filters.category && filters.category !== 'all') {
    query = query.eq('category', filters.category);
  }
  if (filters.issuer && filters.issuer !== 'all') {
    query = query.eq('issuer', filters.issuer);
  }
  if (filters.credentialType) {
    query = query.eq('credential_type', filters.credentialType);
  }
  if (filters.verificationStatus) {
    query = query.eq('verification_status', filters.verificationStatus);
  }
  if (filters.visibility) {
    query = query.eq('visibility', filters.visibility);
  }
  if (filters.issueDateFrom) {
    query = query.gte('issue_date', filters.issueDateFrom);
  }
  if (filters.issueDateTo) {
    query = query.lte('issue_date', filters.issueDateTo);
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().replace(/,/g, '');
    query = query.or(
      `title.ilike.%${q}%,issuer.ilike.%${q}%,category.ilike.%${q}%,credential_id.ilike.%${q}%`
    );
  }

  const sortBy = filters.sortBy ?? 'created_at';
  const ascending = filters.sortOrder === 'asc';
  query = query.order(sortBy, { ascending });

  const { data, error } = await query;
  if (error) throw normalizeError(error, 'Failed to fetch certificates.');
  return (data ?? []) as Certificate[];
}

export async function searchCertificates(
  client: SupabaseClient,
  searchTerm: string,
  extraFilters: Omit<CertificateFilters, 'search'> = {}
): Promise<Certificate[]> {
  return getCertificates(client, { ...extraFilters, search: searchTerm });
}

export async function getCertificateById(
  client: SupabaseClient,
  id: string
): Promise<Certificate | null> {
  const { data, error } = await client
    .from('certificates')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load certificate.');
  return data as Certificate | null;
}

export async function updateCertificate(
  client: SupabaseClient,
  userId: string,
  id: string,
  input: CertificateUpdateInput & {
    file_path?: string | null;
    file_type?: Certificate['file_type'];
    file_name?: string | null;
    file_size_bytes?: number | null;
  }
): Promise<Certificate> {
  const parsed = certificateUpdateSchema.parse(input);

  const updatePayload: Record<string, unknown> = {
    ...parsed,
    updated_at: new Date().toISOString(),
  };

  if ('file_path' in input) updatePayload.file_path = input.file_path;
  if ('file_type' in input) updatePayload.file_type = input.file_type;
  if ('file_name' in input) updatePayload.file_name = input.file_name;
  if ('file_size_bytes' in input) updatePayload.file_size_bytes = input.file_size_bytes;

  const { data, error } = await client
    .from('certificates')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to update certificate.');

  const cert = data as Certificate;
  await logAuditEvent(client, userId, 'certificate.updated', 'certificate', cert.id, {
    title: cert.title,
  });

  return cert;
}

export async function deleteCertificate(
  client: SupabaseClient,
  userId: string,
  certificate: Pick<Certificate, 'id' | 'title' | 'file_path'>
): Promise<{ storageCleanedUp: boolean }> {
  const { error } = await client
    .from('certificates')
    .delete()
    .eq('id', certificate.id);

  if (error) throw normalizeError(error, 'Failed to delete certificate.');

  let storageCleanedUp = true;
  if (certificate.file_path) {
    try {
      await deleteCertificateFile(client, certificate.file_path, 2);
    } catch (storageError) {
      storageCleanedUp = false;
      console.warn('[CERTALOOM] Storage cleanup deferred:', storageError);
    }
  }

  await logAuditEvent(client, userId, 'certificate.deleted', 'certificate', certificate.id, {
    title: certificate.title,
    storageCleanedUp,
  });

  return { storageCleanedUp };
}

export async function getAuditLogs(
  client: SupabaseClient,
  limit = 10
): Promise<AuditLog[]> {
  const { data, error } = await client
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw normalizeError(error, 'Failed to fetch recent activity.');
  return (data ?? []) as AuditLog[];
}

export async function getDashboardStats(client: SupabaseClient): Promise<DashboardStats> {
  const [certificates, recentActivity] = await Promise.all([
    getCertificates(client, { sortBy: 'created_at', sortOrder: 'desc' }),
    getAuditLogs(client, 8),
  ]);

  const categoryCounts = new Map<string, number>();
  let verifiedCount = 0;
  let expiringSoonCount = 0;

  for (const cert of certificates) {
    categoryCounts.set(cert.category, (categoryCounts.get(cert.category) ?? 0) + 1);
    if (cert.verification_status === 'verified') verifiedCount++;
    if (isExpiringWithinDays(cert.expiry_date, 60)) expiringSoonCount++;
  }

  const byCategory = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalCertificates: certificates.length,
    verifiedCount,
    expiringSoonCount,
    categoriesCount: categoryCounts.size,
    byCategory,
    recentCertificates: certificates.slice(0, 5),
    expiringSoon: certificates
      .filter((cert) => isExpiringWithinDays(cert.expiry_date, 60))
      .sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)))
      .slice(0, 5),
    recentActivity,
  };
}
