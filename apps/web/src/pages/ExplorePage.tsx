import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, ChevronLeft, ChevronRight, GitCompareArrows, Search } from 'lucide-react';
import {
  CREDENTIAL_TYPES,
  CREDENTIAL_TYPE_LABELS,
  DIFFICULTY_LEVELS,
  PRICING_CLASSIFICATIONS,
  PRICING_CLASSIFICATION_LABELS,
  VERIFICATION_STATE_LABELS,
  formatDate,
  formatFee,
  type DifficultyLevel,
  type PricingClassification,
} from '@certaloom/shared';
import {
  getCertificateCategories,
  getOrganizations,
  saveCertification,
  searchCertificationProgrammes,
} from '@certaloom/services';
import { Badge, Button, Card, CardContent } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function ExplorePage() {
  const { user } = useAuth();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>('');
  const [credentialType, setCredentialType] = useState('');
  const [pricingClassification, setPricingClassification] = useState<PricingClassification | ''>('');
  const [freeOnly, setFreeOnly] = useState(false);
  const [examRequired, setExamRequired] = useState<'all' | 'yes' | 'no'>('all');
  const [page, setPage] = useState(1);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => getCertificateCategories(supabase),
    staleTime: 300_000,
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => getOrganizations(supabase),
    staleTime: 300_000,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: [
      'explore-programmes',
      search,
      categoryId,
      organizationId,
      difficulty,
      credentialType,
      pricingClassification,
      freeOnly,
      examRequired,
      page,
    ],
    queryFn: () =>
      searchCertificationProgrammes(supabase, {
        search,
        categoryId: categoryId || undefined,
        organizationId: organizationId || undefined,
        difficulty,
        credentialType: (credentialType || '') as '' | (typeof CREDENTIAL_TYPES)[number],
        pricingClassification,
        freeOnly,
        examinationRequired: examRequired === 'all' ? null : examRequired === 'yes',
        page,
        pageSize: 12,
      }),
  });

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const handleSave = async (certId: string) => {
    if (!user) {
      setNotice('Sign in to save certifications to your account.');
      return;
    }
    try {
      await saveCertification(supabase, user.id, certId);
      setNotice('Saved to your learning bookmarks.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save certification.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">
            Explore certifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search published programmes with verified pricing classifications and official sources.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compareIds.length > 0 && (
            <Link to={`/compare?ids=${compareIds.join(',')}`}>
              <Button variant="secondary" size="sm">
                <GitCompareArrows className="h-4 w-4" />
                Compare ({compareIds.length})
              </Button>
            </Link>
          )}
          <Link to="/submit">
            <Button variant="outline" size="sm">
              Suggest certification
            </Button>
          </Link>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-paper px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span>{notice}</span>
          <button
            onClick={() => setNotice(null)}
            className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500 dark:text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, description, or keywords..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-paper pl-9 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Issuer"
            value={organizationId}
            onChange={(e) => {
              setOrganizationId(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as DifficultyLevel | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All difficulties</option>
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d} value={d}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>

          <select
            aria-label="Credential type"
            value={credentialType}
            onChange={(e) => {
              setCredentialType(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All credential types</option>
            {CREDENTIAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {CREDENTIAL_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            aria-label="Pricing"
            value={pricingClassification}
            onChange={(e) => {
              setPricingClassification(e.target.value as PricingClassification | '');
              setFreeOnly(false);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All pricing types</option>
            {PRICING_CLASSIFICATIONS.map((p) => (
              <option key={p} value={p}>
                {PRICING_CLASSIFICATION_LABELS[p]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-3">
            <select
              aria-label="Exam required"
              value={examRequired}
              onChange={(e) => {
                setExamRequired(e.target.value as 'all' | 'yes' | 'no');
                setPage(1);
              }}
              className="h-9 flex-1 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">Exam: Any</option>
              <option value="yes">Exam required</option>
              <option value="no">No exam</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => {
                  setFreeOnly(e.target.checked);
                  setPage(1);
                }}
              />
              Free only
            </label>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          Directory tables are not yet available on your database. Apply the Phase 02 migration (`20261222000003_phase02_discovery_learning.sql`) to enable public discovery.
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-paper dark:border-slate-800 dark:bg-slate-900" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No published certifications match your filters
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Official programmes are added only once reviewed and sourced. Suggest a certification to queue it for moderation.
            </p>
            <Link to="/submit" className="mt-4 inline-block">
              <Button variant="outline" size="sm">
                Suggest a certification
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((cert) => {
              const pricing = cert.pricing;
              const pricingLabel = pricing
                ? PRICING_CLASSIFICATION_LABELS[pricing.pricing_classification]
                : PRICING_CLASSIFICATION_LABELS.pricing_unknown;
              const isSelected = compareIds.includes(cert.id);

              return (
                <Card key={cert.id} className="flex flex-col justify-between">
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={pricing?.pricing_classification === 'completely_free' ? 'success' : 'info'}>
                        {pricingLabel}
                      </Badge>
                      <Badge variant="neutral">{cert.difficulty}</Badge>
                    </div>

                    <Link to={`/explore/${cert.slug}`} className="mt-3 block">
                      <h2 className="line-clamp-2 text-base font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-white">
                        {cert.title}
                      </h2>
                    </Link>

                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {cert.organization?.name ?? 'Unknown organization'}
                    </p>

                    {cert.short_description && (
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                        {cert.short_description}
                      </p>
                    )}

                    <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div>
                        <dt>Course fee</dt>
                        <dd className="font-medium text-slate-800 dark:text-slate-200">
                          {pricing ? formatFee(pricing.course_fee, pricing.currency) : 'Unknown'}
                        </dd>
                      </div>
                      <div>
                        <dt>Exam fee</dt>
                        <dd className="font-medium text-slate-800 dark:text-slate-200">
                          {pricing ? formatFee(pricing.exam_fee, pricing.currency) : 'Unknown'}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      {VERIFICATION_STATE_LABELS[cert.verification_state]}
                      {cert.last_verified_at ? ` · Reviewed ${formatDate(cert.last_verified_at)}` : ''}
                    </p>
                  </CardContent>

                  <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
                    <Link
                      to={`/explore/${cert.slug}`}
                      className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                    >
                      View details
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleCompare(cert.id)}
                        title="Add to comparison"
                        aria-pressed={isSelected}
                        className={`h-9 rounded px-3 text-xs font-medium ${
                          isSelected
                            ? 'bg-ink text-paper'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Compare'}
                      </button>
                      <button
                        onClick={() => handleSave(cert.id)}
                        title="Save certification"
                        aria-label="Save certification"
                        className="flex h-9 w-9 items-center justify-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm text-slate-600 dark:text-slate-400">
              <span>
                Page {data.page} of {data.totalPages} ({data.total} programmes)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
