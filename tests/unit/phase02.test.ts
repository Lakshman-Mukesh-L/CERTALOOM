import { describe, expect, it } from 'vitest';
import {
  calculateLearningSummary,
  classifyCertificationPricing,
  formatFee,
  isPricingExpired,
  isValidLearningTransition,
  submissionSchema,
  type CertificationProgramme,
  type LearningPlan,
} from '@certaloom/shared';
import { generateGroundedRecommendations } from '@certaloom/services';

describe('Pricing classification strictness', () => {
  it('classifies completely free ONLY when course, exam, and certificate fees are all 0', () => {
    expect(
      classifyCertificationPricing({ courseFee: 0, examFee: 0, certificateFee: 0 })
    ).toBe('completely_free');
  });

  it('never classifies as completely free when any fee is null (unknown)', () => {
    expect(
      classifyCertificationPricing({ courseFee: 0, examFee: null, certificateFee: 0 })
    ).toBe('pricing_unknown');
    expect(
      classifyCertificationPricing({ courseFee: 0, examFee: 0, certificateFee: null })
    ).toBe('pricing_unknown');
  });

  it('distinguishes free course with paid exam', () => {
    expect(
      classifyCertificationPricing({ courseFee: 0, examFee: 150, certificateFee: 0 })
    ).toBe('free_course_paid_exam');
  });

  it('distinguishes free course with paid certificate', () => {
    expect(
      classifyCertificationPricing({ courseFee: 0, examFee: 0, certificateFee: 49 })
    ).toBe('free_course_paid_certificate');
  });

  it('handles conditional / partially free pricing', () => {
    expect(
      classifyCertificationPricing({
        courseFee: 0,
        examFee: 100,
        certificateFee: 0,
        isConditional: true,
      })
    ).toBe('partially_free_conditional');
  });

  it('formats unknown fee as Unknown and zero as Free', () => {
    expect(formatFee(null)).toBe('Unknown');
    expect(formatFee(0)).toBe('Free');
    expect(formatFee(150, 'USD')).toBe('$150.00');
  });

  it('detects expired promotional pricing dates', () => {
    expect(isPricingExpired('2020-01-01')).toBe(true);
    expect(isPricingExpired('2099-01-01')).toBe(false);
    expect(isPricingExpired(null)).toBe(false);
  });
});

describe('Learning plan transitions & summary', () => {
  it('validates allowed status transitions', () => {
    expect(isValidLearningTransition('planned', 'in_progress')).toBe(true);
    expect(isValidLearningTransition('in_progress', 'completed')).toBe(true);
    expect(isValidLearningTransition('interested', 'completed')).toBe(false);
  });

  it('computes learning dashboard summary accurately', () => {
    const mockPlans: LearningPlan[] = [
      {
        id: '1',
        user_id: 'u1',
        certification_id: 'c1',
        status: 'in_progress',
        priority: 'high',
        target_date: '2020-01-01',
        exam_date: '2099-06-01',
        completion_date: null,
        progress: 60,
        personal_notes: null,
        linked_certificate_id: null,
        created_at: '',
        updated_at: '',
      },
      {
        id: '2',
        user_id: 'u1',
        certification_id: 'c2',
        status: 'completed',
        priority: 'medium',
        target_date: null,
        exam_date: null,
        completion_date: '2026-01-01',
        progress: 100,
        personal_notes: null,
        linked_certificate_id: 'vault-1',
        created_at: '',
        updated_at: '',
      },
    ];

    const summary = calculateLearningSummary(mockPlans);
    expect(summary.total).toBe(2);
    expect(summary.active).toBe(1);
    expect(summary.completed).toBe(1);
    expect(summary.upcomingExams).toBe(1);
    expect(summary.overdue).toBe(1);
    expect(summary.averageProgress).toBe(80);
  });
});

describe('Submission validation', () => {
  it('rejects non-http official URLs', () => {
    expect(
      submissionSchema.safeParse({
        organization_name: 'Example Org',
        certification_title: 'Example Cert',
        official_url: 'ftp://example.com',
      }).success
    ).toBe(false);
  });
});

describe('Grounded AI recommendations', () => {
  it('recommends only from supplied database records and warns about unknown pricing', () => {
    const mockCert: CertificationProgramme = {
      id: 'cert-101',
      organization_id: 'org-1',
      category_id: null,
      title: 'Cloud Security Foundations',
      slug: 'cloud-security-foundations',
      short_description: 'Core cloud security controls and IAM.',
      description: null,
      subcategory: null,
      credential_type: 'certification',
      difficulty: 'beginner',
      eligibility: null,
      prerequisites: ['Basic networking'],
      skills: ['IAM', 'Encryption', 'Networking'],
      estimated_duration: '4 weeks',
      estimated_hours: 20,
      course_available: true,
      examination_required: true,
      examination_details: null,
      validity_period: '2 years',
      renewal_information: null,
      official_url: 'https://example.org/cert',
      exam_url: null,
      credential_info_url: null,
      verification_state: 'information_sourced',
      publication_status: 'published',
      last_verified_at: null,
      created_at: '',
      updated_at: '',
      organization: { id: 'org-1', name: 'Test Org', slug: 'test-org', logo_url: null, verification_portal_url: null },
      pricing: null,
    };

    const res = generateGroundedRecommendations(
      {
        careerTarget: 'Cloud Security Engineer',
        experienceLevel: 'beginner',
        existingSkills: ['Networking'],
        preferredDomains: ['Cloud'],
        learningGoals: 'Learn IAM and cloud defense',
        budgetMax: 200,
        weeklyHours: 5,
      },
      [mockCert]
    );

    expect(res.recommendations).toHaveLength(1);
    expect(res.recommendations[0].certificationId).toBe('cert-101');
    expect(res.recommendations[0].matchedSkills).toEqual(['Networking']);
    expect(res.recommendations[0].missingSkills).toEqual(['IAM', 'Encryption']);
    expect(res.recommendations[0].warnings[0]).toContain('No verified pricing');
    expect(res.declaredSkills).toEqual(['Networking']);
    expect(res.inferredSkillGaps).toContain('IAM');
  });
});
