import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AppError,
  ACTIVE_VERIFICATION_STATUSES,
  canTransitionVerificationStatus,
  evidenceLinkSchema,
  reviewDecisionSchema,
  showcasePublishSchema,
  slugify,
  verificationRequestSchema,
  type CredentialEvidence,
  type CredentialVerificationEvent,
  type CredentialVerificationRequest,
  type CredentialVerificationReview,
  type CredentialVerificationStatus,
  type EvidenceType,
  type IssuerVerificationMethod,
  type PublicShowcaseEntry,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';
import { logAuditEvent } from '../certificates/index.js';
import { uploadCertificate } from '../storage/index.js';

export async function createVerificationRequest(
  client: SupabaseClient,
  userId: string,
  input: unknown
): Promise<CredentialVerificationRequest> {
  const parsed = verificationRequestSchema.parse(input);

  // Guard against duplicate active verification requests for the same Vault certificate
  if (parsed.certificate_id) {
    const { data: existing } = await client
      .from('credential_verification_requests')
      .select('id, status')
      .eq('certificate_id', parsed.certificate_id)
      .in('status', ACTIVE_VERIFICATION_STATUSES)
      .maybeSingle();

    if (existing) {
      throw new AppError(
        'An active verification request already exists for this certificate.',
        'DUPLICATE_VERIFICATION_REQUEST',
        409
      );
    }
  }

  const { data, error } = await client
    .from('credential_verification_requests')
    .insert({
      user_id: userId,
      certificate_id: parsed.certificate_id ?? null,
      organization_id: parsed.organization_id ?? null,
      issuer_name: parsed.issuer_name,
      credential_title: parsed.credential_title,
      issue_date: parsed.issue_date ?? null,
      credential_reference_id: parsed.credential_reference_id ?? null,
      issuer_verification_url: parsed.issuer_verification_url ?? null,
      status: 'pending',
      verification_method: parsed.issuer_verification_url ? 'human_review' : 'unavailable',
      verified_at: null,
    })
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to submit verification request.');

  await client.from('credential_verification_events').insert({
    request_id: data.id,
    actor_id: userId,
    actor_type: 'user',
    from_status: 'not_submitted',
    to_status: 'pending',
    reason: 'Submitted for verification review.',
  });

  await logAuditEvent(
    client,
    userId,
    'verification.submitted',
    'credential_verification_request',
    data.id,
    { title: parsed.credential_title, issuer: parsed.issuer_name }
  );

  return data as CredentialVerificationRequest;
}

export async function getVerificationRequests(
  client: SupabaseClient,
  filter?: { status?: CredentialVerificationStatus }
): Promise<CredentialVerificationRequest[]> {
  let query = client
    .from('credential_verification_requests')
    .select('*')
    .order('submitted_at', { ascending: false });

  if (filter?.status) {
    query = query.eq('status', filter.status);
  }

  const { data, error } = await query;
  if (error) throw normalizeError(error, 'Failed to load verification requests.');
  return (data ?? []) as CredentialVerificationRequest[];
}

export async function getVerificationRequestById(
  client: SupabaseClient,
  requestId: string
): Promise<CredentialVerificationRequest | null> {
  const { data, error } = await client
    .from('credential_verification_requests')
    .select('*')
    .eq('id', requestId)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load verification request.');
  if (!data) return null;

  const [evidenceRes, eventsRes] = await Promise.all([
    client
      .from('credential_evidence')
      .select('*')
      .eq('request_id', requestId)
      .order('created_at', { ascending: false }),
    client
      .from('credential_verification_events')
      .select('*')
      .eq('request_id', requestId)
      .order('created_at', { ascending: false }),
  ]);

  return {
    ...(data as CredentialVerificationRequest),
    evidence: (evidenceRes.data ?? []) as CredentialEvidence[],
    events: (eventsRes.data ?? []) as CredentialVerificationEvent[],
  };
}

export async function attachEvidenceFile(
  client: SupabaseClient,
  userId: string,
  requestId: string,
  evidenceType: EvidenceType,
  file: File,
  notes?: string
): Promise<CredentialEvidence> {
  const evidenceId = crypto.randomUUID();
  const uploaded = await uploadCertificate(client, userId, `evidence-${evidenceId}`, file);

  const { data, error } = await client
    .from('credential_evidence')
    .insert({
      id: evidenceId,
      request_id: requestId,
      user_id: userId,
      evidence_type: evidenceType,
      file_path: uploaded.path,
      file_name: uploaded.fileName,
      file_type: uploaded.fileType,
      file_size_bytes: uploaded.fileSizeBytes,
      notes: notes?.trim() || null,
    })
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to record evidence metadata.');
  return data as CredentialEvidence;
}

export async function attachEvidenceLink(
  client: SupabaseClient,
  userId: string,
  requestId: string,
  input: unknown
): Promise<CredentialEvidence> {
  const parsed = evidenceLinkSchema.parse(input);
  const { data, error } = await client
    .from('credential_evidence')
    .insert({
      request_id: requestId,
      user_id: userId,
      evidence_type: parsed.evidence_type,
      source_url: parsed.source_url,
      notes: parsed.notes ?? null,
    })
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to attach evidence link.');
  return data as CredentialEvidence;
}

export async function resubmitVerificationRequest(
  client: SupabaseClient,
  userId: string,
  request: Pick<CredentialVerificationRequest, 'id' | 'status'>
): Promise<void> {
  if (!canTransitionVerificationStatus(request.status, 'pending', 'user')) {
    throw new AppError(
      `Cannot resubmit a request currently in "${request.status}" status.`,
      'INVALID_STATUS_TRANSITION',
      400
    );
  }

  const { error } = await client
    .from('credential_verification_requests')
    .update({ status: 'pending', updated_at: new Date().toISOString() })
    .eq('id', request.id);

  if (error) throw normalizeError(error, 'Failed to resubmit verification request.');

  await client.from('credential_verification_events').insert({
    request_id: request.id,
    actor_id: userId,
    actor_type: 'user',
    from_status: request.status,
    to_status: 'pending',
    reason: 'Owner provided additional information and resubmitted.',
  });
}

export async function submitReviewerDecision(
  client: SupabaseClient,
  reviewerId: string,
  request: Pick<CredentialVerificationRequest, 'id' | 'status' | 'certificate_id' | 'credential_title'>,
  input: unknown
): Promise<CredentialVerificationReview> {
  const parsed = reviewDecisionSchema.parse(input);

  if (!canTransitionVerificationStatus(request.status, parsed.decision, 'reviewer')) {
    throw new AppError(
      `Transition from "${request.status}" to "${parsed.decision}" is not permitted.`,
      'INVALID_STATUS_TRANSITION',
      400
    );
  }

  const { data: review, error: reviewError } = await client
    .from('credential_verification_reviews')
    .insert({
      request_id: request.id,
      reviewer_id: reviewerId,
      decision: parsed.decision,
      reason: parsed.reason,
      internal_notes: parsed.internal_notes ?? null,
    })
    .select()
    .single();

  if (reviewError) throw normalizeError(reviewError, 'Failed to record review decision.');

  const verifiedAt = parsed.decision === 'verified' ? new Date().toISOString() : null;
  const { error: updateError } = await client
    .from('credential_verification_requests')
    .update({
      status: parsed.decision,
      decision_reason: parsed.reason,
      reviewer_feedback: parsed.reviewer_feedback ?? parsed.reason,
      verified_at: verifiedAt,
      verification_method:
        parsed.decision === 'unable_to_verify' ? 'unavailable' : 'human_review',
    })
    .eq('id', request.id);

  if (updateError) throw normalizeError(updateError, 'Failed to update verification request status.');

  await client.from('credential_verification_events').insert({
    request_id: request.id,
    actor_id: reviewerId,
    actor_type: 'reviewer',
    from_status: request.status,
    to_status: parsed.decision,
    reason: parsed.reason,
  });

  await logAuditEvent(
    client,
    reviewerId,
    `verification.${parsed.decision}`,
    'credential_verification_request',
    request.id,
    { title: request.credential_title, decision: parsed.decision }
  );

  return review as CredentialVerificationReview;
}

export async function getReviewsForRequest(
  client: SupabaseClient,
  requestId: string
): Promise<CredentialVerificationReview[]> {
  const { data, error } = await client
    .from('credential_verification_reviews')
    .select('*')
    .eq('request_id', requestId)
    .order('created_at', { ascending: false });

  if (error) throw normalizeError(error, 'Failed to load review history.');
  return (data ?? []) as CredentialVerificationReview[];
}

export async function getIssuerVerificationMethod(
  client: SupabaseClient,
  organizationId: string
): Promise<IssuerVerificationMethod | null> {
  const { data, error } = await client
    .from('issuer_verification_methods')
    .select('*')
    .eq('organization_id', organizationId)
    .maybeSingle();

  if (error) return null;
  return data as IssuerVerificationMethod | null;
}

// ============================================================================
// Public Credential Showcase (explicit opt-in; ZERO private evidence exposed)
// ============================================================================

export async function publishToShowcase(
  client: SupabaseClient,
  userId: string,
  input: unknown
): Promise<PublicShowcaseEntry> {
  const parsed = showcasePublishSchema.parse(input);
  const publicSlug = `${slugify(parsed.credential_title).slice(0, 48)}-${parsed.certificate_id.slice(0, 8)}`;

  const { data, error } = await client
    .from('public_credential_showcase')
    .upsert(
      {
        user_id: userId,
        certificate_id: parsed.certificate_id,
        public_slug: publicSlug,
        credential_title: parsed.credential_title,
        issuer_name: parsed.issuer_name,
        issue_date: parsed.issue_date ?? null,
        verification_status: parsed.verification_status,
        verified_at: parsed.verified_at ?? null,
        issuer_verification_url: parsed.issuer_verification_url ?? null,
        is_visible: true,
        published_at: new Date().toISOString(),
      },
      { onConflict: 'certificate_id' }
    )
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to publish credential to showcase.');
  return data as PublicShowcaseEntry;
}

export async function removeFromShowcase(
  client: SupabaseClient,
  certificateId: string
): Promise<void> {
  const { error } = await client
    .from('public_credential_showcase')
    .delete()
    .eq('certificate_id', certificateId);

  if (error) throw normalizeError(error, 'Failed to remove credential from showcase.');
}

export async function getMyShowcaseEntries(
  client: SupabaseClient
): Promise<PublicShowcaseEntry[]> {
  const { data, error } = await client
    .from('public_credential_showcase')
    .select('*')
    .order('published_at', { ascending: false });

  if (error) throw normalizeError(error, 'Failed to load showcase entries.');
  return (data ?? []) as PublicShowcaseEntry[];
}

export async function getPublicShowcaseBySlug(
  client: SupabaseClient,
  publicSlug: string
): Promise<PublicShowcaseEntry | null> {
  const { data, error } = await client
    .from('public_credential_showcase')
    .select(
      'id, user_id, certificate_id, public_slug, credential_title, issuer_name, issue_date, verification_status, verified_at, issuer_verification_url, is_visible, published_at, updated_at'
    )
    .eq('public_slug', publicSlug)
    .eq('is_visible', true)
    .maybeSingle();

  if (error) return null;
  return data as PublicShowcaseEntry | null;
}
