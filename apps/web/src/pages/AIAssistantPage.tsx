import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import {
  DIFFICULTY_LEVELS,
  type DifficultyLevel,
  type RecommendationResponse,
} from '@certaloom/shared';
import {
  addToLearningPlan,
  generateGroundedRecommendations,
  searchCertificationProgrammes,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select, Textarea } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function AIAssistantPage() {
  const { user } = useAuth();
  const [careerTarget, setCareerTarget] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<DifficultyLevel>('beginner');
  const [existingSkills, setExistingSkills] = useState('');
  const [preferredDomains, setPreferredDomains] = useState('');
  const [learningGoals, setLearningGoals] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('');
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: catalogue } = useQuery({
    queryKey: ['published-catalogue-for-ai'],
    queryFn: () => searchCertificationProgrammes(supabase, { page: 1, pageSize: 50 }),
    staleTime: 120_000,
  });

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const items = catalogue?.items ?? [];

    const response = generateGroundedRecommendations(
      {
        careerTarget: careerTarget.trim() || 'Technology Professional',
        experienceLevel,
        existingSkills: existingSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredDomains: preferredDomains
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        learningGoals,
        budgetMax: budgetMax.trim() ? Number(budgetMax) : null,
        weeklyHours: weeklyHours.trim() ? Number(weeklyHours) : null,
      },
      items
    );

    setResult(response);
  };

  const handleAddConfirmed = async (certificationId: string) => {
    if (!user) return;
    await addToLearningPlan(supabase, user.id, certificationId, 'planned');
    setNotice('Added to your My Learning plan after confirmation.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Sparkles className="h-5 w-5 text-[#315B85]" />
          AI Learning Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Generate a skill-gap analysis and learning roadmap grounded exclusively in published CERTALOOM database records.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Your Learning Profile</CardTitle>
          <CardDescription>
            Currently evaluating {catalogue?.items.length ?? 0} published certification programmes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Career target"
              placeholder="e.g. Cloud Security Engineer"
              value={careerTarget}
              onChange={(e) => setCareerTarget(e.target.value)}
              required
            />
            <Select
              label="Current experience level"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as DifficultyLevel)}
            >
              {DIFFICULTY_LEVELS.map((d) => (
                <option key={d} value={d}>
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </option>
              ))}
            </Select>
            <Input
              label="Existing skills (comma-separated)"
              placeholder="Linux, Python, Networking"
              value={existingSkills}
              onChange={(e) => setExistingSkills(e.target.value)}
            />
            <Input
              label="Preferred domains (comma-separated)"
              placeholder="Cloud Computing, Cybersecurity"
              value={preferredDomains}
              onChange={(e) => setPreferredDomains(e.target.value)}
            />
            <Input
              label="Max budget (optional, USD)"
              type="number"
              min={0}
              placeholder="e.g. 300"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />
            <Input
              label="Weekly study hours (optional)"
              type="number"
              min={1}
              placeholder="e.g. 6"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Learning goals"
                placeholder="Describe what you want to achieve in the next 6–12 months..."
                value={learningGoals}
                onChange={(e) => setLearningGoals(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit">Generate Recommendations</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {result.disclaimer}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Your Declared Skills</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {result.declaredSkills.length > 0 ? (
                  result.declaredSkills.map((s) => (
                    <Badge key={s} variant="info">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">None entered.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">AI-Identified Skill Gaps</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {result.inferredSkillGaps.length > 0 ? (
                  result.inferredSkillGaps.map((s) => (
                    <Badge key={s} variant="warning">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">
                    Add published certifications to surface skill gaps.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {result.recommendations.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                No published certifications are currently in the database to recommend. Add verified programmes via Administration first.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {result.recommendations.map((rec) => (
                <Card key={rec.certificationId}>
                  <CardContent className="p-5 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-[#315B85] dark:text-[#8FAFD0]">
                          Step {rec.sequenceOrder}
                        </span>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                          {rec.title}
                        </h3>
                        <p className="text-xs text-slate-500">{rec.organizationName}</p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => handleAddConfirmed(rec.certificationId)}>
                        Add to Learning Plan
                      </Button>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{rec.relevanceReason}</p>
                    <p className="text-xs text-slate-500">
                      <strong>{rec.pricingLabel}</strong> · {rec.estimatedCostSummary}
                      {rec.estimatedDuration ? ` · Duration: ${rec.estimatedDuration}` : ''}
                    </p>
                    {rec.warnings.map((w, i) => (
                      <p key={i} className="text-xs text-amber-700 dark:text-amber-400">
                        Note: {w}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
