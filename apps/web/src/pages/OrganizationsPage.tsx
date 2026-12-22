import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, ExternalLink, Search } from 'lucide-react';
import { PRICING_CLASSIFICATION_LABELS, formatDate } from '@certaloom/shared';
import { getOrganizationBySlug, getOrganizations } from '@certaloom/services';
import { Badge, Card, CardContent } from '@certaloom/ui';
import { supabase } from '../lib/supabase';

export function OrganizationsPage() {
  const [search, setSearch] = useState('');
  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ['organizations', search],
    queryFn: () => getOrganizations(supabase, search),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Organizations
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Verified issuing organizations and their official certification portals.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search organizations, industry, country..."
          className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading organizations...</div>
      ) : organizations.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              No organizations published yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Organizations appear here once reviewed and approved in Administration.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {organizations.map((org) => (
            <Link key={org.id} to={`/organizations/${org.slug}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="p-5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {org.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {[org.industry, org.country].filter(Boolean).join(' · ') || 'Issuing organization'}
                  </p>
                  {org.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                      {org.description}
                    </p>
                  )}
                  <p className="mt-3 text-[11px] text-slate-400">
                    Reviewed {formatDate(org.last_reviewed_at)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrganizationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['organization', slug],
    queryFn: () => getOrganizationBySlug(supabase, slug!),
    enabled: Boolean(slug),
  });

  if (isLoading) return <div className="py-12 text-center text-sm text-slate-500">Loading...</div>;
  if (!data?.organization) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-slate-500">
          Organization not found.
        </CardContent>
      </Card>
    );
  }

  const { organization: org, programmes } = data;

  return (
    <div className="space-y-6">
      <Link
        to="/organizations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Organizations
      </Link>

      <Card>
        <CardContent className="p-6 space-y-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{org.name}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {org.description || 'No description provided yet.'}
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs">
            {org.website_url && (
              <a href={org.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#315B85] hover:underline dark:text-[#8FAFD0]">
                Official Website <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {org.certification_portal_url && (
              <a href={org.certification_portal_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#315B85] hover:underline dark:text-[#8FAFD0]">
                Certification Portal <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {org.verification_portal_url && (
              <a href={org.verification_portal_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#315B85] hover:underline dark:text-[#8FAFD0]">
                Verification Portal <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
        Published Programmes ({programmes.length})
      </h2>

      {programmes.length === 0 ? (
        <p className="text-sm text-slate-500">No published programmes linked to this organization yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {programmes.map((p) => (
            <Link key={p.id} to={`/explore/${p.slug}`}>
              <Card className="h-full hover:shadow-md transition-shadow">
                <CardContent className="p-4 space-y-2">
                  <Badge variant="info">
                    {p.pricing
                      ? PRICING_CLASSIFICATION_LABELS[p.pricing.pricing_classification]
                      : PRICING_CLASSIFICATION_LABELS.pricing_unknown}
                  </Badge>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500">{p.difficulty}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
