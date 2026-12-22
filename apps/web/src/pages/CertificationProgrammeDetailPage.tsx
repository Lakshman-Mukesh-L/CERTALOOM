import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, BookOpenCheck, ExternalLink, GitCompareArrows } from 'lucide-react';
import {
  CREDENTIAL_TYPE_LABELS,
  PRICING_CLASSIFICATION_LABELS,
  VERIFICATION_STATE_LABELS,
  formatDate,
  formatFee,
  isPricingExpired,
} from '@certaloom/shared';
import {
  addToLearningPlan,
  getCertificationProgrammeBySlug,
  saveCertification,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function CertificationProgrammeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);

  const { data: cert, isLoading } = useQuery({
    queryKey: ['certification-programme', slug],
    queryFn: () => getCertificationProgrammeBySlug(supabase, slug!),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading certification...</div>;
  }

  if (!cert) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Certification not found
          </p>
          <Link to="/explore" className="mt-4 inline-block">
            <Button variant="outline">Back to Explore</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const pricing = cert.pricing;
  const expiredPromo = isPricingExpired(pricing?.valid_until);

  const handleSave = async () => {
    if (!user) return navigate('/login');
    await saveCertification(supabase, user.id, cert.id);
    setMessage('Saved to your certification bookmarks.');
  };

  const handleAddToPlan = async (status: 'planned' | 'in_progress' | 'completed') => {
    if (!user) return navigate('/login');
    await addToLearningPlan(supabase, user.id, cert.id, status);
    setMessage(`Added to My Learning with status "${status.replace('_', ' ')}".`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSave}>
            <Bookmark className="h-4 w-4" /> Save
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleAddToPlan('planned')}>
            <BookOpenCheck className="h-4 w-4" /> Add to Plan
          </Button>
          <Button size="sm" onClick={() => handleAddToPlan('in_progress')}>
            Mark as Pursuing
          </Button>
          <Link to={`/compare?ids=${cert.id}`}>
            <Button variant="outline" size="sm">
              <GitCompareArrows className="h-4 w-4" /> Compare
            </Button>
          </Link>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{VERIFICATION_STATE_LABELS[cert.verification_state]}</Badge>
              <Badge variant="neutral">{cert.difficulty}</Badge>
              <Badge variant="neutral">{CREDENTIAL_TYPE_LABELS[cert.credential_type]}</Badge>
            </div>
            <CardTitle className="mt-2 text-2xl">{cert.title}</CardTitle>
            {cert.organization && (
              <Link
                to={`/organizations/${cert.organization.slug}`}
                className="text-sm font-medium text-[#315B85] hover:underline dark:text-[#8FAFD0]"
              >
                {cert.organization.name}
              </Link>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            {cert.description && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Overview</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">
                  {cert.description}
                </p>
              </section>
            )}

            {cert.skills.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skills Covered</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cert.skills.map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            {cert.prerequisites.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prerequisites</h3>
                <ul className="mt-1.5 list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1">
                  {cert.prerequisites.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            )}

            {cert.eligibility && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Eligibility</h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{cert.eligibility}</p>
              </section>
            )}

            {cert.examination_details && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Examination Details</h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{cert.examination_details}</p>
              </section>
            )}

            {cert.sources && cert.sources.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Official Sources & Evidence</h3>
                <ul className="mt-2 space-y-2">
                  {cert.sources.map((src) => (
                    <li key={src.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                      <a
                        href={src.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#315B85] hover:underline dark:text-[#8FAFD0]"
                      >
                        {src.source_title} <ExternalLink className="h-3 w-3" />
                      </a>
                      {src.evidence_notes && (
                        <p className="mt-1 text-slate-500 dark:text-slate-400">{src.evidence_notes}</p>
                      )}
                      {src.checked_at && (
                        <p className="mt-1 text-[11px] text-slate-400">Checked {formatDate(src.checked_at)}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pricing Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Badge variant={pricing?.pricing_classification === 'completely_free' ? 'success' : 'info'}>
                {pricing
                  ? PRICING_CLASSIFICATION_LABELS[pricing.pricing_classification]
                  : PRICING_CLASSIFICATION_LABELS.pricing_unknown}
              </Badge>

              {expiredPromo && (
                <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  Recorded promotional pricing expired on {formatDate(pricing?.valid_until)}. Verify current pricing on the official website.
                </p>
              )}

              <Row label="Course fee" value={pricing ? formatFee(pricing.course_fee, pricing.currency) : 'Unknown'} />
              <Row label="Exam fee" value={pricing ? formatFee(pricing.exam_fee, pricing.currency) : 'Unknown'} />
              <Row label="Certificate fee" value={pricing ? formatFee(pricing.certificate_fee, pricing.currency) : 'Unknown'} />
              <Row label="Renewal fee" value={pricing ? formatFee(pricing.renewal_fee, pricing.currency) : 'Unknown'} />

              {pricing?.pricing_notes && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{pricing.pricing_notes}</p>
              )}

              <p className="text-[11px] text-slate-400">
                Last verified: {pricing?.verified_at ? formatDate(pricing.verified_at) : 'Not yet verified'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Programme Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Duration" value={cert.estimated_duration || 'Unknown'} />
              <Row label="Exam required" value={cert.examination_required ? 'Yes' : 'No'} />
              <Row label="Validity" value={cert.validity_period || 'Unknown'} />
              <Row label="Renewal" value={cert.renewal_information || 'Unknown'} />
              <Row label="Last reviewed" value={formatDate(cert.last_verified_at)} />

              <div className="space-y-2 pt-2">
                {cert.official_url && (
                  <a href={cert.official_url} target="_blank" rel="noopener noreferrer" className="block">
                    <Button className="w-full" size="sm">
                      Official Programme <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
                {cert.exam_url && (
                  <a href={cert.exam_url} target="_blank" rel="noopener noreferrer" className="block">
                    <Button variant="outline" className="w-full" size="sm">
                      Exam Information <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-900 dark:text-slate-100">{value}</span>
    </div>
  );
}
