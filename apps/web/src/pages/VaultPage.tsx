import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  Grid3X3,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CREDENTIAL_TYPES,
  CREDENTIAL_TYPE_LABELS,
  DEFAULT_CERTIFICATE_CATEGORIES,
  formatDate,
  type Certificate,
  type CredentialType,
  type VerificationStatus,
} from '@certaloom/shared';
import { deleteCertificate, getCertificates, getSignedFileUrl } from '@certaloom/services';
import { Badge, Button, Card, CardContent } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { CertificateFormModal } from '../components/CertificateFormModal';

export function VaultPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [issuer, setIssuer] = useState('all');
  const [credentialType, setCredentialType] = useState<CredentialType | ''>('');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | ''>('');
  const [issueDateFrom, setIssueDateFrom] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const { data: certificates = [], isLoading } = useQuery({
    queryKey: ['certificates', user?.id, search, category, issuer, credentialType, verificationStatus, issueDateFrom],
    queryFn: () =>
      getCertificates(supabase, {
        search,
        category,
        issuer,
        credentialType,
        verificationStatus,
        issueDateFrom: issueDateFrom || undefined,
      }),
    enabled: Boolean(user),
  });

  const uniqueIssuers = useMemo(() => {
    const set = new Set<string>();
    certificates.forEach((c) => set.add(c.issuer));
    return Array.from(set).sort();
  }, [certificates]);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['certificates'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const handleDownload = async (cert: Certificate) => {
    if (!cert.file_path) return;
    try {
      const url = await getSignedFileUrl(supabase, cert.file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Unable to download file.');
    }
  };

  const handleDelete = async (cert: Certificate) => {
    if (!user) return;
    const confirmed = window.confirm(`Delete "${cert.title}"? This action cannot be undone.`);
    if (!confirmed) return;

    try {
      await deleteCertificate(supabase, user.id, cert);
      setActionMessage(`Deleted "${cert.title}".`);
      refresh();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Unable to delete certificate.');
    }
  };

  const statusVariant = (status: VerificationStatus) => {
    if (status === 'verified') return 'success';
    if (status === 'pending') return 'warning';
    if (status === 'rejected') return 'danger';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">
            Vault
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search, filter, manage, and download your private credentials.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingCert(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add certificate
        </Button>
      </div>

      {actionMessage && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-paper px-4 py-2.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span>{actionMessage}</span>
          <button
            onClick={() => setActionMessage(null)}
            className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500 dark:text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, issuer, ID..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-paper pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rule focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All categories</option>
            {DEFAULT_CERTIFICATE_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            aria-label="Filter by issuer"
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All issuers</option>
            {uniqueIssuers.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={credentialType}
            onChange={(e) => setCredentialType(e.target.value as CredentialType | '')}
            aria-label="Filter by credential type"
            className="h-9 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All types</option>
            {CREDENTIAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {CREDENTIAL_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus | '')}
              aria-label="Filter by status"
              className="h-9 flex-1 rounded-lg border border-slate-300 bg-paper px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Any status</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="unverified">Unverified</option>
              <option value="rejected">Rejected</option>
            </select>

            <div className="flex rounded-lg border border-slate-300 p-0.5 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded p-1.5 ${viewMode === 'grid' ? 'bg-ink text-paper' : 'text-slate-500'}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded p-1.5 ${viewMode === 'list' ? 'bg-ink text-paper' : 'text-slate-500'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-6">
            <label htmlFor="vault-issued-from" className="text-sm text-muted">Issued from</label>
            <input
              id="vault-issued-from"
              type="date"
              value={issueDateFrom}
              onChange={(e) => setIssueDateFrom(e.target.value)}
              className="h-9 rounded border border-slate-300 bg-paper px-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {(search || category !== 'all' || issuer !== 'all' || credentialType || verificationStatus || issueDateFrom) && (
              <button
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setIssuer('all');
                  setCredentialType('');
                  setVerificationStatus('');
                  setIssueDateFrom('');
                }}
                className="ml-auto text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
              >
                Clear filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading certificates...
        </div>
      ) : certificates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="h-10 w-10 text-slate-300 dark:text-slate-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
              No certificates found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Add your first credential or adjust your active filters.
            </p>
            <Button
              className="mt-5"
              onClick={() => {
                setEditingCert(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add certificate
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certificates.map((cert) => (
            <Card key={cert.id} className="flex flex-col justify-between transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="info">{cert.category}</Badge>
                  <Badge variant={statusVariant(cert.verification_status)}>
                    <span className="capitalize">{cert.verification_status}</span>
                  </Badge>
                </div>

                <Link to={`/vault/${cert.id}`} className="mt-3 block">
                  <h2 className="line-clamp-2 text-base font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-white">
                    {cert.title}
                  </h2>
                </Link>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{cert.issuer}</p>

                <dl className="mt-4 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex justify-between">
                    <dt>Issued</dt>
                    <dd className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDate(cert.issue_date)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Type</dt>
                    <dd className="font-medium text-slate-700 dark:text-slate-300">
                      {CREDENTIAL_TYPE_LABELS[cert.credential_type]}
                    </dd>
                  </div>
                </dl>
              </CardContent>

              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
                <Link
                  to={`/vault/${cert.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                >
                  <Eye className="h-3.5 w-3.5" /> View
                </Link>
                <div className="flex items-center gap-1">
                  {cert.file_path && (
                    <button
                      onClick={() => handleDownload(cert)}
                      title="Download original"
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white dark:text-slate-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingCert(cert);
                      setModalOpen(true);
                    }}
                    title="Edit"
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white dark:text-slate-400"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(cert)}
                    title="Delete"
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 dark:text-slate-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Certificate</th>
                <th className="px-4 py-3">Issuer</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Issued</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {certificates.map((cert) => (
                <tr key={cert.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    <Link to={`/vault/${cert.id}`} className="hover:underline hover:underline-offset-4">
                      {cert.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{cert.issuer}</td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{cert.category}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {formatDate(cert.issue_date)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(cert.verification_status)}>
                      <span className="capitalize">{cert.verification_status}</span>
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {cert.file_path && (
                        <button
                          onClick={() => handleDownload(cert)}
                          title="Download"
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingCert(cert);
                          setModalOpen(true);
                        }}
                        title="Edit"
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(cert)}
                        title="Delete"
                        className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:text-slate-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <CertificateFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialCertificate={editingCert}
        onSaved={refresh}
      />
    </div>
  );
}
