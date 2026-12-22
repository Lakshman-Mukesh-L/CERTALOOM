import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  canTransitionVerificationStatus,
  evidenceLinkSchema,
  isActiveVerificationStatus,
  reviewDecisionSchema,
  showcasePublishSchema,
  verificationRequestSchema,
} from '@certaloom/shared';
import {
  createVerificationRequest,
  submitReviewerDecision,
} from '@certaloom/services';

describe('Verification status state machine & authorization', () => {
  it('prevents ordinary users from verifying or rejecting credentials', () => {
    expect(canTransitionVerificationStatus('pending', 'verified', 'user')).toBe(false);
    expect(canTransitionVerificationStatus('under_review', 'verified', 'user')).toBe(false);
    expect(canTransitionVerificationStatus('pending', 'rejected', 'user')).toBe(false);
  });

  it('allows owners to resubmit from needs_information to pending', () => {
    expect(canTransitionVerificationStatus('needs_information', 'pending', 'user')).toBe(true);
    expect(canTransitionVerificationStatus('rejected', 'pending', 'user')).toBe(true);
  });

  it('allows authorized reviewers to move pending -> under_review -> verified', () => {
    expect(canTransitionVerificationStatus('pending', 'under_review', 'reviewer')).toBe(true);
    expect(canTransitionVerificationStatus('under_review', 'verified', 'reviewer')).toBe(true);
    expect(canTransitionVerificationStatus('under_review', 'unable_to_verify', 'reviewer')).toBe(true);
  });

  it('rejects direct jump from pending -> verified without review step', () => {
    expect(canTransitionVerificationStatus('pending', 'verified', 'reviewer')).toBe(false);
  });

  it('identifies active verification statuses accurately', () => {
    expect(isActiveVerificationStatus('pending')).toBe(true);
    expect(isActiveVerificationStatus('under_review')).toBe(true);
    expect(isActiveVerificationStatus('needs_information')).toBe(true);
    expect(isActiveVerificationStatus('verified')).toBe(false);
    expect(isActiveVerificationStatus('rejected')).toBe(false);
  });
});

describe('Phase 03 validation schemas', () => {
  it('validates verification submission input', () => {
    expect(
      verificationRequestSchema.safeParse({
        issuer_name: 'Example Issuer',
        credential_title: 'Security Specialist',
        issue_date: '2026-04-01',
        issuer_verification_url: 'https://verify.example.org/123',
      }).success
    ).toBe(true);

    expect(
      verificationRequestSchema.safeParse({
        issuer_name: 'Example Issuer',
        credential_title: 'Security Specialist',
        issuer_verification_url: 'javascript:alert(1)',
      }).success
    ).toBe(false);
  });

  it('requires a reason on review decisions', () => {
    expect(
      reviewDecisionSchema.safeParse({ decision: 'rejected', reason: 'ok' }).success
    ).toBe(false);
    expect(
      reviewDecisionSchema.safeParse({
        decision: 'unable_to_verify',
        reason: 'Issuer verification portal returned no record.',
      }).success
    ).toBe(true);
  });

  it('validates evidence link URLs', () => {
    expect(
      evidenceLinkSchema.safeParse({
        evidence_type: 'issuer_link',
        source_url: 'https://issuer.example.org/badge/abc',
      }).success
    ).toBe(true);
    expect(
      evidenceLinkSchema.safeParse({
        evidence_type: 'issuer_link',
        source_url: 'not-a-url',
      }).success
    ).toBe(false);
  });

  it('validates showcase publish payload', () => {
    expect(
      showcasePublishSchema.safeParse({
        certificate_id: '00000000-0000-0000-0000-000000000001',
        credential_title: 'Verified Credential',
        issuer_name: 'Issuer Inc',
      }).success
    ).toBe(true);
  });
});

describe('Verification service guards', () => {
  it('rejects duplicate active verification request for the same Vault certificate', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: { id: 'req-existing', status: 'pending' },
      error: null,
    });
    const mockClient = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            in: vi.fn().mockReturnValue({
              maybeSingle: maybeSingleMock,
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    await expect(
      createVerificationRequest(mockClient, 'user-1', {
        certificate_id: '00000000-0000-0000-0000-000000000099',
        issuer_name: 'Test Issuer',
        credential_title: 'Test Credential',
      })
    ).rejects.toThrow(/already exists/i);
  });

  it('records review, updates status, appends event, and logs audit on valid transition', async () => {
    const insertReview = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: { id: 'rev-1', decision: 'verified', reason: 'Confirmed via issuer URL' },
          error: null,
        }),
      }),
    });
    const updateReq = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    });
    const insertEvent = vi.fn().mockResolvedValue({ error: null });
    const insertAudit = vi.fn().mockResolvedValue({ error: null });

    const mockClient = {
      from: vi.fn((table: string) => {
        if (table === 'credential_verification_reviews') return { insert: insertReview };
        if (table === 'credential_verification_requests') return { update: updateReq };
        if (table === 'credential_verification_events') return { insert: insertEvent };
        if (table === 'audit_logs') return { insert: insertAudit };
        return {};
      }),
    } as unknown as SupabaseClient;

    const review = await submitReviewerDecision(
      mockClient,
      'reviewer-1',
      {
        id: 'req-1',
        status: 'under_review',
        certificate_id: 'cert-1',
        credential_title: 'Test Cert',
      },
      { decision: 'verified', reason: 'Confirmed via issuer URL' }
    );

    expect(review.decision).toBe('verified');
    expect(insertReview).toHaveBeenCalledTimes(1);
    expect(updateReq).toHaveBeenCalledTimes(1);
    expect(insertEvent).toHaveBeenCalledTimes(1);
    expect(insertAudit).toHaveBeenCalledTimes(1);
  });
});
