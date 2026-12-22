import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import {
  CREDENTIAL_TYPE_LABELS,
  PRICING_CLASSIFICATION_LABELS,
  formatFee,
} from '@certaloom/shared';
import { getCertificationsByIds } from '@certaloom/services';
import { Button, Card, CardContent } from '@certaloom/ui';
import { supabase } from '../lib/supabase';

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const ids = (searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['compare-certifications', ids.join(',')],
    queryFn: () => getCertificationsByIds(supabase, ids),
    enabled: ids.length > 0,
  });

  const remove = (id: string) => {
    const next = ids.filter((x) => x !== id);
    setSearchParams(next.length > 0 ? { ids: next.join(',') } : {});
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4" /> Back to certifications
          </Link>
          <h1 className="page-title mt-1">
            Compare certifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unknown fees and fields are shown as &ldquo;Unknown&rdquo; — never assumed free.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading comparison...</div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Select up to 4 certifications from Explore to compare them side by side.
            </p>
            <Link to="/explore">
              <Button variant="outline">Browse certifications</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="w-44 px-4 py-3 text-sm font-medium text-muted">Field</th>
                {items.map((cert) => (
                  <th key={cert.id} className="px-4 py-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/explore/${cert.slug}`}
                        className="font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-white"
                      >
                        {cert.title}
                      </Link>
                      <button
                        onClick={() => remove(cert.id)}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400"
                        title="Remove from comparison"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <CompareRow label="Issuer" values={items.map((c) => c.organization?.name ?? 'Unknown')} />
              <CompareRow label="Credential type" values={items.map((c) => CREDENTIAL_TYPE_LABELS[c.credential_type])} />
              <CompareRow label="Category" values={items.map((c) => c.category?.name ?? 'Unknown')} />
              <CompareRow label="Difficulty" values={items.map((c) => c.difficulty)} />
              <CompareRow
                label="Pricing class"
                values={items.map((c) =>
                  c.pricing ? PRICING_CLASSIFICATION_LABELS[c.pricing.pricing_classification] : 'Pricing Unknown'
                )}
              />
              <CompareRow
                label="Course cost"
                values={items.map((c) => (c.pricing ? formatFee(c.pricing.course_fee, c.pricing.currency) : 'Unknown'))}
              />
              <CompareRow
                label="Exam cost"
                values={items.map((c) => (c.pricing ? formatFee(c.pricing.exam_fee, c.pricing.currency) : 'Unknown'))}
              />
              <CompareRow
                label="Certificate cost"
                values={items.map((c) => (c.pricing ? formatFee(c.pricing.certificate_fee, c.pricing.currency) : 'Unknown'))}
              />
              <CompareRow label="Duration" values={items.map((c) => c.estimated_duration || 'Unknown')} />
              <CompareRow label="Renewal" values={items.map((c) => c.renewal_information || 'Unknown')} />
              <CompareRow
                label="Prerequisites"
                values={items.map((c) => (c.prerequisites.length > 0 ? c.prerequisites.join(', ') : 'None listed'))}
              />
              <CompareRow
                label="Skills"
                values={items.map((c) => (c.skills.length > 0 ? c.skills.join(', ') : 'Unknown'))}
              />
              <tr>
                <td className="px-4 py-3 text-xs font-medium text-slate-500 dark:text-slate-400">Official link</td>
                {items.map((c) => (
                  <td key={c.id} className="px-4 py-3">
                    {c.official_url ? (
                      <a
                        href={c.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">Unknown</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function CompareRow({ label, values }: { label: string; values: string[] }) {
  return (
    <tr>
      <td className="px-4 py-3 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</td>
      {values.map((val, idx) => (
        <td key={idx} className="px-4 py-3 text-slate-800 dark:text-slate-200">
          {val}
        </td>
      ))}
    </tr>
  );
}
