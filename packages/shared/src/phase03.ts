import { z } from 'zod';

export const CREDENTIAL_VERIFICATION_STATUSES = [
  'not_submitted',
  'pending',
  'under_review',
  'needs_information',
  'verified',
  'rejected',
  'expired',
  'unable_to_verify',
] as const;
export type CredentialVerificationStatus = (typeof CREDENTIAL_VERIFICATION_STATUSES)[number];

export const CREDENTIAL_VERIFICATION_LABELS: Record<CredentialVerificationStatus, string> = {
  not_submitted: 'Not Submitted',
  pending: 'Pending Review',
  under_review: 'Under Review',
  needs_information: 'Needs Information',
  verified: 'Verified',
  rejected: 'Rejected',
  expired: 'Expired',
  unable_to_verify: 'Unable to Verify',
};

export const ACTIVE_VERIFICATION_STATUSES: CredentialVerificationStatus[] = [
  'pending',
  'under_review',
  'needs_information',
];

export const REVIEW_DECISION_STATUSES = [
  'under_review',
  'needs_information',
  'verified',
  'rejected',
  'expired',
  'unable_to_verify',
] as const;
export type ReviewDecisionStatus = (typeof REVIEW_DECISION_STATUSES)[number];

export const EVIDENCE_TYPES = [
  'certificate_file',
  'issuer_link',
  'transcript',
  'badge_record',
  'supporting_document',
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  certificate_file: 'Certificate File',
  issuer_link: 'Issuer Verification Link',
  transcript: 'Transcript',
  badge_record: 'Digital Badge Record',
  supporting_document: 'Supporting Document',
};

export const ISSUER_TRUST_STATES = [
  'information_sourced',
  'information_reviewed',
  'official_link_available',
  'verification_unavailable',
] as const;
export type IssuerTrustState = (typeof ISSUER_TRUST_STATES)[number];

export const ISSUER_TRUST_LABELS: Record<IssuerTrustState, string> = {
  information_sourced: 'Information sourced',
  information_reviewed: 'Information reviewed',
  official_link_available: 'Official verification link available',
  verification_unavailable: 'Issuer verification unavailable',
};

export interface CredentialVerificationRequest {
  id: string;
  user_id: string;
  certificate_id: string | null;
  organization_id: string | null;
  issuer_name: string;
  credential_title: string;
  issue_date: string | null;
  credential_reference_id: string | null;
  issuer_verification_url: string | null;
  status: CredentialVerificationStatus;
  verification_method: 'human_review' | 'automated_check' | 'issuer_link_check' | 'unavailable';
  decision_reason: string | null;
  reviewer_feedback: string | null;
  verified_at: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
  evidence?: CredentialEvidence[];
  events?: CredentialVerificationEvent[];
}

export interface CredentialEvidence {
  id: string;
  request_id: string;
  user_id: string;
  evidence_type: EvidenceType;
  file_path: string | null;
  file_name: string | null;
  file_type: 'PDF' | 'PNG' | 'JPG' | null;
  file_size_bytes: number | null;
  source_url: string | null;
  notes: string | null;
  created_at: string;
}

export interface IssuerVerificationMethod {
  id: string;
  organization_id: string;
  supported_methods: string[];
  trust_state: IssuerTrustState;
  source_references: string[];
  notes: string | null;
  last_reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CredentialVerificationReview {
  id: string;
  request_id: string;
  reviewer_id: string;
  decision: ReviewDecisionStatus;
  reason: string;
  internal_notes: string | null;
  created_at: string;
}

export interface CredentialVerificationEvent {
  id: string;
  request_id: string;
  actor_id: string | null;
  actor_type: 'user' | 'reviewer' | 'system_check';
  from_status: string | null;
  to_status: string;
  reason: string | null;
  created_at: string;
}

export interface PublicShowcaseEntry {
  id: string;
  user_id: string;
  certificate_id: string;
  public_slug: string;
  credential_title: string;
  issuer_name: string;
  issue_date: string | null;
  verification_status: CredentialVerificationStatus;
  verified_at: string | null;
  issuer_verification_url: string | null;
  is_visible: boolean;
  published_at: string;
  updated_at: string;
}

/**
 * Allowed verification workflow transitions.
 * Owners may ONLY resubmit from `needs_information` back to `pending`.
 * Only authorized reviewers may set `under_review`, `needs_information`,
 * `verified`, `rejected`, `expired`, or `unable_to_verify`.
 */
export const ALLOWED_VERIFICATION_TRANSITIONS: Record<
  CredentialVerificationStatus,
  CredentialVerificationStatus[]
> = {
  not_submitted: ['pending'],
  pending: ['under_review', 'needs_information', 'rejected', 'unable_to_verify'],
  under_review: ['needs_information', 'verified', 'rejected', 'unable_to_verify'],
  needs_information: ['pending', 'under_review', 'rejected', 'unable_to_verify'],
  verified: ['expired', 'under_review'],
  rejected: ['pending'],
  expired: ['pending'],
  unable_to_verify: ['pending', 'under_review'],
};

export function canTransitionVerificationStatus(
  from: CredentialVerificationStatus,
  to: CredentialVerificationStatus,
  actorRole: 'user' | 'reviewer'
): boolean {
  if (from === to) return false;
  if (!ALLOWED_VERIFICATION_TRANSITIONS[from].includes(to)) return false;

  if (actorRole === 'user') {
    return (
      to === 'pending' &&
      (from === 'not_submitted' ||
        from === 'needs_information' ||
        from === 'rejected' ||
        from === 'expired' ||
        from === 'unable_to_verify')
    );
  }

  return (
    to === 'under_review' ||
    to === 'needs_information' ||
    to === 'verified' ||
    to === 'rejected' ||
    to === 'expired' ||
    to === 'unable_to_verify'
  );
}

export function isActiveVerificationStatus(status: CredentialVerificationStatus): boolean {
  return ACTIVE_VERIFICATION_STATUSES.includes(status);
}

const optionalHttpUrl = z
  .union([
    z
      .string()
      .url('Enter a valid URL')
      .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Use http:// or https://'),
    z.literal(''),
    z.null(),
  ])
  .optional()
  .transform((v) => (v === '' || v === undefined ? null : v));

export const verificationRequestSchema = z.object({
  certificate_id: z.string().uuid().nullable().optional(),
  organization_id: z.string().uuid().nullable().optional(),
  issuer_name: z.string().trim().min(2, 'Issuer name is required').max(160),
  credential_title: z.string().trim().min(2, 'Credential title is required').max(220),
  issue_date: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  credential_reference_id: z.string().trim().max(120).nullable().optional(),
  issuer_verification_url: optionalHttpUrl,
});

export const reviewDecisionSchema = z.object({
  decision: z.enum(REVIEW_DECISION_STATUSES),
  reason: z.string().trim().min(3, 'Explain the review decision (min 3 characters)').max(2000),
  reviewer_feedback: z.string().trim().max(2000).nullable().optional(),
  internal_notes: z.string().trim().max(2000).nullable().optional(),
});

export const evidenceLinkSchema = z.object({
  evidence_type: z.enum(EVIDENCE_TYPES),
  source_url: z
    .string()
    .url('Enter a valid evidence URL')
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Use http:// or https://'),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const showcasePublishSchema = z.object({
  certificate_id: z.string().uuid(),
  credential_title: z.string().trim().min(2).max(220),
  issuer_name: z.string().trim().min(2).max(160),
  issue_date: z.string().nullable().optional(),
  verification_status: z.enum(CREDENTIAL_VERIFICATION_STATUSES).default('not_submitted'),
  verified_at: z.string().nullable().optional(),
  issuer_verification_url: optionalHttpUrl,
});
