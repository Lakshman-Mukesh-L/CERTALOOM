import {
  PRICING_CLASSIFICATION_LABELS,
  formatFee,
  recommendationInputSchema,
  type CertificationProgramme,
  type CertificationRecommendation,
  type DifficultyLevel,
  type RecommendationInput,
  type RecommendationResponse,
} from '@certaloom/shared';

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
};

/**
 * Generates grounded certification recommendations strictly from actual
 * database certification records. Never invents courses, prices, or URLs.
 */
export function generateGroundedRecommendations(
  input: RecommendationInput,
  catalogue: CertificationProgramme[]
): RecommendationResponse {
  const parsed = recommendationInputSchema.parse(input);
  const declaredSkills = parsed.existingSkills.map((s) => s.trim()).filter(Boolean);
  const declaredLower = new Set(declaredSkills.map((s) => s.toLowerCase()));
  const domainKeywords = parsed.preferredDomains.map((d) => d.toLowerCase());
  const targetTokens = `${parsed.careerTarget} ${parsed.learningGoals}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const inferredGapSet = new Set<string>();

  const scored = catalogue.map((cert) => {
    let score = 0;
    const warnings: string[] = [];

    const haystack = `${cert.title} ${cert.short_description ?? ''} ${cert.description ?? ''} ${cert.category?.name ?? ''} ${cert.skills.join(' ')}`.toLowerCase();

    for (const token of targetTokens) {
      if (haystack.includes(token)) score += 3;
    }

    for (const domain of domainKeywords) {
      if (haystack.includes(domain)) score += 4;
    }

    // Difficulty progression match
    const userRank = DIFFICULTY_RANK[parsed.experienceLevel];
    const certRank = DIFFICULTY_RANK[cert.difficulty];
    if (certRank === userRank) score += 4;
    else if (certRank === userRank + 1) score += 3;
    else if (certRank < userRank) score += 1;

    // Skill matching & gap analysis
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    for (const skill of cert.skills) {
      if (declaredLower.has(skill.toLowerCase())) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }

    score += Math.min(matchedSkills.length, 4) * 2;
    score += Math.min(missingSkills.length, 4);

    // Budget check (never assume unknown fee is free!)
    const pricing = cert.pricing;
    let estimatedCostSummary = 'Pricing unknown';
    let pricingLabel = PRICING_CLASSIFICATION_LABELS.pricing_unknown;

    if (pricing) {
      pricingLabel = PRICING_CLASSIFICATION_LABELS[pricing.pricing_classification];
      const parts = [
        `Course: ${formatFee(pricing.course_fee, pricing.currency)}`,
        `Exam: ${formatFee(pricing.exam_fee, pricing.currency)}`,
        `Certificate: ${formatFee(pricing.certificate_fee, pricing.currency)}`,
      ];
      estimatedCostSummary = parts.join(' · ');

      const knownTotal =
        (pricing.course_fee ?? 0) +
        (pricing.exam_fee ?? 0) +
        (pricing.certificate_fee ?? 0);
      const hasUnknown =
        pricing.course_fee === null ||
        (cert.examination_required && pricing.exam_fee === null) ||
        pricing.certificate_fee === null;

      if (hasUnknown) {
        warnings.push('One or more fee components are unknown — verify official pricing before enrolling.');
      }
      if (parsed.budgetMax !== null && !hasUnknown && knownTotal > parsed.budgetMax) {
        score -= 5;
        warnings.push(`Estimated known cost exceeds your budget of ${formatFee(parsed.budgetMax, pricing.currency)}.`);
      }
    } else {
      warnings.push('No verified pricing record is attached to this programme.');
    }

    const reasonParts: string[] = [];
    if (matchedSkills.length > 0) {
      reasonParts.push(`builds on your skills in ${matchedSkills.slice(0, 3).join(', ')}`);
    }
    if (missingSkills.length > 0) {
      reasonParts.push(`closes skill gaps in ${missingSkills.slice(0, 3).join(', ')}`);
    }
    if (reasonParts.length === 0) {
      reasonParts.push(`aligns with your ${parsed.experienceLevel} level and ${parsed.careerTarget} goal`);
    }

    return {
      cert,
      score,
      matchedSkills,
      missingSkills,
      pricingLabel,
      estimatedCostSummary,
      relevanceReason: `Recommended because it ${reasonParts.join(' and ')}.`,
      warnings,
      certRank,
    };
  });

  // Sort by score descending, then difficulty ascending for logical roadmap sequence
  const top = scored
    .sort((a, b) => b.score - a.score || a.certRank - b.certRank)
    .slice(0, 6);

  // Order final roadmap from foundational to advanced
  const ordered = [...top].sort((a, b) => a.certRank - b.certRank || b.score - a.score);

  const recommendations: CertificationRecommendation[] = ordered.map((entry, idx) => {
    entry.missingSkills.forEach((s) => inferredGapSet.add(s));
    return {
      certificationId: entry.cert.id,
      title: entry.cert.title,
      organizationName: entry.cert.organization?.name ?? 'Unknown issuer',
      relevanceReason: entry.relevanceReason,
      matchedSkills: entry.matchedSkills,
      missingSkills: entry.missingSkills,
      prerequisites: entry.cert.prerequisites,
      estimatedDuration: entry.cert.estimated_duration,
      pricingLabel: entry.pricingLabel,
      estimatedCostSummary: entry.estimatedCostSummary,
      sequenceOrder: idx + 1,
      warnings: entry.warnings,
    };
  });

  return {
    recommendations,
    declaredSkills,
    inferredSkillGaps: Array.from(inferredGapSet).slice(0, 12),
    provider: 'certaloom-grounded-matcher-v1',
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Recommendations are generated exclusively from published CERTALOOM database records. Review official pricing, eligibility, and URLs before enrolling. Nothing is added to your learning plan without your confirmation.',
  };
}
