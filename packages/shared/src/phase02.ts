import { z } from 'zod';
import { CREDENTIAL_TYPES } from './constants/index.js';

export const PHASE02_CATEGORIES = [
  { slug: 'artificial-intelligence', name: 'Artificial Intelligence' },
  { slug: 'machine-learning', name: 'Machine Learning' },
  { slug: 'data-science', name: 'Data Science' },
  { slug: 'cloud-computing', name: 'Cloud Computing' },
  { slug: 'cybersecurity', name: 'Cybersecurity' },
  { slug: 'software-development', name: 'Software Development' },
  { slug: 'database-management', name: 'Database Management' },
  { slug: 'networking', name: 'Networking' },
  { slug: 'devops', name: 'DevOps' },
  { slug: 'web-development', name: 'Web Development' },
  { slug: 'mobile-development', name: 'Mobile Development' },
  { slug: 'ui-ux-design', name: 'UI/UX Design' },
  { slug: 'business-and-management', name: 'Business and Management' },
  { slug: 'digital-marketing', name: 'Digital Marketing' },
  { slug: 'other', name: 'Other' },
] as const;

export const DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const PRICING_CLASSIFICATIONS = [
  'completely_free',
  'free_course_paid_exam',
  'free_course_paid_certificate',
  'paid_certification',
  'partially_free_conditional',
  'pricing_unknown',
] as const;
export type PricingClassification = (typeof PRICING_CLASSIFICATIONS)[number];

export const PRICING_CLASSIFICATION_LABELS: Record<PricingClassification, string> = {
  completely_free: 'Completely Free',
  free_course_paid_exam: 'Free Course, Paid Exam',
  free_course_paid_certificate: 'Free Course, Paid Certificate',
  paid_certification: 'Paid Certification',
  partially_free_conditional: 'Partially Free / Conditional',
  pricing_unknown: 'Pricing Unknown',
};

export const VERIFICATION_STATES = [
  'information_sourced',
  'information_reviewed',
  'official_link_available',
  'officially_verified',
] as const;
export type VerificationState = (typeof VERIFICATION_STATES)[number];

export const VERIFICATION_STATE_LABELS: Record<VerificationState, string> = {
  information_sourced: 'Information sourced',
  information_reviewed: 'Information reviewed',
  official_link_available: 'Official verification link available',
  officially_verified: 'Officially verified by an authorized source',
};

export const PUBLICATION_STATUSES = ['draft', 'published', 'archived'] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const LEARNING_STATUSES = [
  'interested',
  'planned',
  'in_progress',
  'exam_scheduled',
  'completed',
  'paused',
  'abandoned',
] as const;
export type LearningStatus = (typeof LEARNING_STATUSES)[number];

export const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  interested: 'Interested',
  planned: 'Planned',
  in_progress: 'In Progress',
  exam_scheduled: 'Exam Scheduled',
  completed: 'Completed',
  paused: 'Paused',
  abandoned: 'Abandoned',
};

export const LEARNING_PRIORITIES = ['low', 'medium', 'high'] as const;
export type LearningPriority = (typeof LEARNING_PRIORITIES)[number];

export const USER_ROLES = ['user', 'moderator', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website_url: string | null;
  logo_url: string | null;
  country: string | null;
  industry: string | null;
  certification_portal_url: string | null;
  verification_portal_url: string | null;
  status: 'active' | 'draft' | 'archived';
  last_reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificationPricing {
  id: string;
  certification_id: string;
  course_fee: number | null;
  exam_fee: number | null;
  certificate_fee: number | null;
  renewal_fee: number | null;
  currency: string;
  pricing_classification: PricingClassification;
  pricing_notes: string | null;
  source_url: string | null;
  source_title: string | null;
  verification_status: 'unverified' | 'sourced' | 'reviewed' | 'verified';
  valid_from: string | null;
  valid_until: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificationSource {
  id: string;
  certification_id: string;
  source_url: string;
  source_title: string;
  source_type: 'official_page' | 'exam_guide' | 'pricing_page' | 'verification_portal' | 'policy' | 'other';
  evidence_notes: string | null;
  checked_at: string | null;
  created_at: string;
}

export interface CertificationProgramme {
  id: string;
  organization_id: string;
  category_id: string | null;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  subcategory: string | null;
  credential_type: (typeof CREDENTIAL_TYPES)[number];
  difficulty: DifficultyLevel;
  eligibility: string | null;
  prerequisites: string[];
  skills: string[];
  estimated_duration: string | null;
  estimated_hours: number | null;
  course_available: boolean;
  examination_required: boolean;
  examination_details: string | null;
  validity_period: string | null;
  renewal_information: string | null;
  official_url: string | null;
  exam_url: string | null;
  credential_info_url: string | null;
  verification_state: VerificationState;
  publication_status: PublicationStatus;
  last_verified_at: string | null;
  created_at: string;
  updated_at: string;
  organization?: Pick<Organization, 'id' | 'name' | 'slug' | 'logo_url' | 'verification_portal_url'> | null;
  pricing?: CertificationPricing | null;
  sources?: CertificationSource[];
  category?: { id: string; slug: string; name: string } | null;
}

export interface DiscoveryFilters {
  search?: string;
  organizationId?: string;
  categoryId?: string;
  difficulty?: DifficultyLevel | '';
  credentialType?: (typeof CREDENTIAL_TYPES)[number] | '';
  examinationRequired?: boolean | null;
  pricingClassification?: PricingClassification | '';
  freeOnly?: boolean;
  maxEstimatedHours?: number | null;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SavedCertification {
  id: string;
  user_id: string;
  certification_id: string;
  created_at: string;
  certification?: CertificationProgramme | null;
}

export interface LearningPlan {
  id: string;
  user_id: string;
  certification_id: string;
  status: LearningStatus;
  priority: LearningPriority;
  target_date: string | null;
  exam_date: string | null;
  completion_date: string | null;
  progress: number;
  personal_notes: string | null;
  linked_certificate_id: string | null;
  created_at: string;
  updated_at: string;
  certification?: CertificationProgramme | null;
}

export interface UserSkillProfile {
  id: string;
  user_id: string;
  skill_name: string;
  proficiency_level: DifficultyLevel;
  source: 'user_declared' | 'ai_inferred';
  created_at: string;
  updated_at: string;
}

export interface CertificationSubmission {
  id: string;
  submitted_by: string;
  organization_name: string;
  certification_title: string;
  official_url: string;
  supporting_information: string | null;
  review_status: 'pending' | 'approved' | 'rejected';
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface RecommendationInput {
  careerTarget: string;
  experienceLevel: DifficultyLevel;
  existingSkills: string[];
  preferredDomains: string[];
  learningGoals: string;
  budgetMax: number | null;
  weeklyHours: number | null;
}

export interface CertificationRecommendation {
  certificationId: string;
  title: string;
  organizationName: string;
  relevanceReason: string;
  matchedSkills: string[];
  missingSkills: string[];
  prerequisites: string[];
  estimatedDuration: string | null;
  pricingLabel: string;
  estimatedCostSummary: string;
  sequenceOrder: number;
  warnings: string[];
}

export interface RecommendationResponse {
  recommendations: CertificationRecommendation[];
  declaredSkills: string[];
  inferredSkillGaps: string[];
  provider: string;
  generatedAt: string;
  disclaimer: string;
}

/**
 * Classifies certification pricing strictly.
 * NEVER classifies a certification as `completely_free` when any required fee is null (unknown).
 */
export function classifyCertificationPricing(input: {
  courseFee: number | null;
  examFee: number | null;
  certificateFee: number | null;
  examinationRequired?: boolean;
  isConditional?: boolean;
}): PricingClassification {
  if (input.isConditional) return 'partially_free_conditional';

  const { courseFee, examFee, certificateFee } = input;
  const effectiveExamFee = input.examinationRequired === false ? 0 : examFee;

  // All fees known and zero => completely free
  if (courseFee === 0 && effectiveExamFee === 0 && certificateFee === 0) {
    return 'completely_free';
  }

  // Free course, paid exam
  if (courseFee === 0 && effectiveExamFee !== null && effectiveExamFee > 0) {
    return 'free_course_paid_exam';
  }

  // Free course, paid certificate
  if (courseFee === 0 && certificateFee !== null && certificateFee > 0) {
    return 'free_course_paid_certificate';
  }

  // Any required fee is positively paid
  if (
    (courseFee !== null && courseFee > 0) ||
    (effectiveExamFee !== null && effectiveExamFee > 0) ||
    (certificateFee !== null && certificateFee > 0)
  ) {
    return 'paid_certification';
  }

  return 'pricing_unknown';
}

export function formatFee(amount: number | null | undefined, currency = 'USD'): string {
  if (amount === null || amount === undefined) return 'Unknown';
  if (amount === 0) return 'Free';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function isPricingExpired(validUntil: string | null | undefined): boolean {
  if (!validUntil) return false;
  const date = new Date(`${validUntil}T23:59:59`);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < Date.now();
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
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

export const organizationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens'),
  description: z.string().trim().max(2000).nullable().optional(),
  website_url: optionalHttpUrl,
  logo_url: optionalHttpUrl,
  country: z.string().trim().max(100).nullable().optional(),
  industry: z.string().trim().max(120).nullable().optional(),
  certification_portal_url: optionalHttpUrl,
  verification_portal_url: optionalHttpUrl,
  status: z.enum(['active', 'draft', 'archived']).default('active'),
});

export const certificationProgrammeSchema = z.object({
  organization_id: z.string().uuid(),
  category_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(220),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  short_description: z.string().trim().max(400).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  subcategory: z.string().trim().max(120).nullable().optional(),
  credential_type: z.enum(CREDENTIAL_TYPES).default('certification'),
  difficulty: z.enum(DIFFICULTY_LEVELS).default('intermediate'),
  eligibility: z.string().trim().max(1000).nullable().optional(),
  prerequisites: z.array(z.string().trim().min(1)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  estimated_duration: z.string().trim().max(120).nullable().optional(),
  estimated_hours: z.number().int().positive().nullable().optional(),
  course_available: z.boolean().default(true),
  examination_required: z.boolean().default(true),
  examination_details: z.string().trim().max(2000).nullable().optional(),
  validity_period: z.string().trim().max(120).nullable().optional(),
  renewal_information: z.string().trim().max(1000).nullable().optional(),
  official_url: optionalHttpUrl,
  exam_url: optionalHttpUrl,
  credential_info_url: optionalHttpUrl,
  verification_state: z.enum(VERIFICATION_STATES).default('information_sourced'),
  publication_status: z.enum(PUBLICATION_STATUSES).default('draft'),
});

export const pricingInputSchema = z.object({
  certification_id: z.string().uuid(),
  course_fee: z.number().min(0).nullable(),
  exam_fee: z.number().min(0).nullable(),
  certificate_fee: z.number().min(0).nullable(),
  renewal_fee: z.number().min(0).nullable().optional(),
  currency: z.string().trim().length(3).default('USD'),
  is_conditional: z.boolean().optional(),
  pricing_notes: z.string().trim().max(1500).nullable().optional(),
  source_url: optionalHttpUrl,
  source_title: z.string().trim().max(200).nullable().optional(),
  verification_status: z.enum(['unverified', 'sourced', 'reviewed', 'verified']).default('sourced'),
});

export const learningPlanUpdateSchema = z.object({
  status: z.enum(LEARNING_STATUSES).optional(),
  priority: z.enum(LEARNING_PRIORITIES).optional(),
  target_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()]).optional(),
  exam_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()]).optional(),
  completion_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  personal_notes: z.string().trim().max(4000).nullable().optional(),
  linked_certificate_id: z.string().uuid().nullable().optional(),
});

export const submissionSchema = z.object({
  organization_name: z.string().trim().min(2, 'Organization name is required').max(160),
  certification_title: z.string().trim().min(2, 'Certification title is required').max(220),
  official_url: z
    .string()
    .url('Enter a valid official URL')
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Use http:// or https://'),
  supporting_information: z.string().trim().max(3000).nullable().optional(),
});

export const recommendationInputSchema = z.object({
  careerTarget: z.string().trim().min(2, 'Enter your target role or goal').max(200),
  experienceLevel: z.enum(DIFFICULTY_LEVELS),
  existingSkills: z.array(z.string().trim().min(1)).default([]),
  preferredDomains: z.array(z.string().trim().min(1)).default([]),
  learningGoals: z.string().trim().max(1000).default(''),
  budgetMax: z.number().min(0).nullable().default(null),
  weeklyHours: z.number().positive().max(100).nullable().default(null),
});

export const ALLOWED_LEARNING_TRANSITIONS: Record<LearningStatus, LearningStatus[]> = {
  interested: ['planned', 'in_progress', 'paused', 'abandoned'],
  planned: ['interested', 'in_progress', 'exam_scheduled', 'paused', 'abandoned'],
  in_progress: ['exam_scheduled', 'completed', 'paused', 'abandoned'],
  exam_scheduled: ['in_progress', 'completed', 'paused', 'abandoned'],
  completed: ['in_progress'],
  paused: ['planned', 'in_progress', 'exam_scheduled', 'abandoned'],
  abandoned: ['interested', 'planned'],
};

export function isValidLearningTransition(from: LearningStatus, to: LearningStatus): boolean {
  if (from === to) return true;
  return ALLOWED_LEARNING_TRANSITIONS[from].includes(to);
}

export function calculateLearningSummary(plans: LearningPlan[]) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  let planned = 0;
  let active = 0;
  let completed = 0;
  let upcomingExams = 0;
  let overdue = 0;
  let progressSum = 0;
  let progressCount = 0;

  for (const plan of plans) {
    if (plan.status === 'planned' || plan.status === 'interested') planned++;
    if (plan.status === 'in_progress' || plan.status === 'exam_scheduled') active++;
    if (plan.status === 'completed') completed++;

    if (plan.exam_date && plan.status !== 'completed' && plan.status !== 'abandoned') {
      const exam = new Date(`${plan.exam_date}T00:00:00`);
      if (!Number.isNaN(exam.getTime()) && exam.getTime() >= now.getTime()) {
        upcomingExams++;
      }
    }

    if (
      plan.target_date &&
      plan.status !== 'completed' &&
      plan.status !== 'abandoned'
    ) {
      const target = new Date(`${plan.target_date}T00:00:00`);
      if (!Number.isNaN(target.getTime()) && target.getTime() < now.getTime()) {
        overdue++;
      }
    }

    if (plan.status !== 'abandoned') {
      progressSum += plan.progress;
      progressCount++;
    }
  }

  return {
    total: plans.length,
    planned,
    active,
    completed,
    upcomingExams,
    overdue,
    averageProgress: progressCount > 0 ? Math.round(progressSum / progressCount) : 0,
  };
}
