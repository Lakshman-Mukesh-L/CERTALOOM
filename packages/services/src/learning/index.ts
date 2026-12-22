import type { SupabaseClient } from '@supabase/supabase-js';
import {
  learningPlanUpdateSchema,
  submissionSchema,
  type CertificationSubmission,
  type DifficultyLevel,
  type LearningPlan,
  type LearningStatus,
  type SavedCertification,
  type UserRole,
  type UserSkillProfile,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';
import { logAuditEvent } from '../certificates/index.js';

export async function getUserRoles(
  client: SupabaseClient,
  userId: string
): Promise<UserRole[]> {
  const { data, error } = await client
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (error) return [];
  return (data ?? []).map((r) => r.role as UserRole);
}

export async function getSavedCertifications(
  client: SupabaseClient
): Promise<SavedCertification[]> {
  const { data, error } = await client
    .from('user_saved_certifications')
    .select(
      `
      *,
      certification:certification_programmes(
        *,
        organization:organizations(id, name, slug, logo_url, verification_portal_url),
        pricing:certification_pricing(*),
        category:certificate_categories(id, slug, name)
      )
    `
    )
    .order('created_at', { ascending: false });

  if (error) throw normalizeError(error, 'Failed to load saved certifications.');
  return (data ?? []) as SavedCertification[];
}

export async function saveCertification(
  client: SupabaseClient,
  userId: string,
  certificationId: string
): Promise<void> {
  const { error } = await client
    .from('user_saved_certifications')
    .upsert(
      { user_id: userId, certification_id: certificationId },
      { onConflict: 'user_id,certification_id' }
    );

  if (error) throw normalizeError(error, 'Failed to save certification.');
}

export async function unsaveCertification(
  client: SupabaseClient,
  userId: string,
  certificationId: string
): Promise<void> {
  const { error } = await client
    .from('user_saved_certifications')
    .delete()
    .eq('user_id', userId)
    .eq('certification_id', certificationId);

  if (error) throw normalizeError(error, 'Failed to remove saved certification.');
}

export async function getLearningPlans(
  client: SupabaseClient
): Promise<LearningPlan[]> {
  const { data, error } = await client
    .from('user_learning_plans')
    .select(
      `
      *,
      certification:certification_programmes(
        *,
        organization:organizations(id, name, slug, logo_url, verification_portal_url),
        pricing:certification_pricing(*),
        category:certificate_categories(id, slug, name)
      )
    `
    )
    .order('updated_at', { ascending: false });

  if (error) throw normalizeError(error, 'Failed to load learning plans.');
  return (data ?? []) as LearningPlan[];
}

export async function addToLearningPlan(
  client: SupabaseClient,
  userId: string,
  certificationId: string,
  status: LearningStatus = 'planned'
): Promise<LearningPlan> {
  const { data, error } = await client
    .from('user_learning_plans')
    .upsert(
      {
        user_id: userId,
        certification_id: certificationId,
        status,
        progress: status === 'completed' ? 100 : 0,
      },
      { onConflict: 'user_id,certification_id' }
    )
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to add to learning plan.');
  return data as LearningPlan;
}

export async function updateLearningPlan(
  client: SupabaseClient,
  planId: string,
  input: unknown
): Promise<LearningPlan> {
  const parsed = learningPlanUpdateSchema.parse(input);
  const payload: Record<string, unknown> = {
    ...parsed,
    updated_at: new Date().toISOString(),
  };

  if (parsed.target_date === '') payload.target_date = null;
  if (parsed.exam_date === '') payload.exam_date = null;
  if (parsed.completion_date === '') payload.completion_date = null;

  if (parsed.status === 'completed' && parsed.progress === undefined) {
    payload.progress = 100;
  }

  const { data, error } = await client
    .from('user_learning_plans')
    .update(payload)
    .eq('id', planId)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to update learning plan.');
  return data as LearningPlan;
}

export async function deleteLearningPlan(
  client: SupabaseClient,
  planId: string
): Promise<void> {
  const { error } = await client.from('user_learning_plans').delete().eq('id', planId);
  if (error) throw normalizeError(error, 'Failed to remove learning plan.');
}

export async function getUserSkills(client: SupabaseClient): Promise<UserSkillProfile[]> {
  const { data, error } = await client
    .from('user_skill_profiles')
    .select('*')
    .order('skill_name', { ascending: true });

  if (error) throw normalizeError(error, 'Failed to load skill profile.');
  return (data ?? []) as UserSkillProfile[];
}

export async function upsertUserSkill(
  client: SupabaseClient,
  userId: string,
  skillName: string,
  proficiencyLevel: DifficultyLevel = 'intermediate',
  source: 'user_declared' | 'ai_inferred' = 'user_declared'
): Promise<UserSkillProfile> {
  const { data, error } = await client
    .from('user_skill_profiles')
    .upsert(
      {
        user_id: userId,
        skill_name: skillName.trim(),
        proficiency_level: proficiencyLevel,
        source,
      },
      { onConflict: 'user_id,normalized_skill' }
    )
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to save skill.');
  return data as UserSkillProfile;
}

export async function createSubmission(
  client: SupabaseClient,
  userId: string,
  input: unknown
): Promise<CertificationSubmission> {
  const parsed = submissionSchema.parse(input);
  const { data, error } = await client
    .from('certification_submissions')
    .insert({
      submitted_by: userId,
      organization_name: parsed.organization_name,
      certification_title: parsed.certification_title,
      official_url: parsed.official_url,
      supporting_information: parsed.supporting_information ?? null,
      review_status: 'pending',
    })
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to submit certification.');
  await logAuditEvent(
    client,
    userId,
    'certification_submission.created',
    'certification_submission',
    data.id,
    { title: parsed.certification_title }
  );
  return data as CertificationSubmission;
}

export async function getSubmissions(
  client: SupabaseClient
): Promise<CertificationSubmission[]> {
  const { data, error } = await client
    .from('certification_submissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw normalizeError(error, 'Failed to load submissions.');
  return (data ?? []) as CertificationSubmission[];
}

export async function reviewSubmission(
  client: SupabaseClient,
  moderatorUserId: string,
  submissionId: string,
  decision: 'approved' | 'rejected',
  reviewNotes?: string
): Promise<CertificationSubmission> {
  const { data, error } = await client
    .from('certification_submissions')
    .update({
      review_status: decision,
      review_notes: reviewNotes?.trim() || null,
      reviewed_by: moderatorUserId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to review submission.');
  await logAuditEvent(
    client,
    moderatorUserId,
    `certification_submission.${decision}`,
    'certification_submission',
    submissionId,
    { decision }
  );
  return data as CertificationSubmission;
}
