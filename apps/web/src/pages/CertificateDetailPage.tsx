import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Trash2,
} from 'lucide-react';
import { CREDENTIAL_TYPE_LABELS, formatBytes, formatDate } from '@certaloom/shared';
import { deleteCertificate, getCertificateById, getSignedFileUrl } from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { CertificateFormModal } from '../components/CertificateFormModal';

export function CertificateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const { data: cert, isLoading } = useQuery({
    queryKey: ['certificate', id],
    queryFn: () => getCertificateById(supabase, id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    let active = true;
    if (!cert?.file_path) {
      setSignedUrl(null);
      return;
    }

    getSignedFileUrl(supabase, cert.file_path)
      .then((url) => {
        if (active) setSignedUrl(url);
      })
      .catch(() => {
        if (active) setSignedUrl(null);
      });

    return () => {
      active = false;
    };
  }, [cert?.file_path]);

  if (isLoading) {
    return <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading certificate...</div>;
  }

  if (!cert) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Certificate not found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            It may have been deleted or belongs to another account.
          </p>
          <Link to="/vault" className="mt-4 inline-block">
            <Button variant="outline">Back to vault</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const handleDelete = async () => {
    if (!user) return;
    if (!window.confirm(`Delete "${cert.title}"? This action cannot be undone.`)) return;
    await deleteCertificate(supabase, user.id, cert);
    void queryClient.invalidateQueries({ queryKey: ['certificates'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    navigate('/vault');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/vault"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to vault
        </Link>

        <div className="flex items-center gap-2">
          {signedUrl && (
            <a href={signedUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                Download
              </Button>
            </a>
          )}
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" />
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete} className="text-[#C42B1C] hover:bg-[#FDECEA] hover:text-[#A82417] dark:text-[#FF7A6B] dark:hover:bg-[#FF7A6B]/10">
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Document Preview */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{cert.category}</Badge>
              <Badge variant={cert.verification_status === 'verified' ? 'success' : 'neutral'}>
                <span className="capitalize">{cert.verification_status}</span>
              </Badge>
              <Badge variant="neutral"><span className="capitalize">{cert.visibility}</span></Badge>
            </div>
            <h1 className="mt-3 font-serif text-[1.875rem] leading-tight tracking-display">{cert.title}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{cert.issuer}</p>
          </CardHeader>
          <CardContent>
            {signedUrl && cert.file_type === 'PDF' ? (
              <iframe
                src={signedUrl}
                title={cert.title}
                className="h-[520px] w-full rounded-lg border border-slate-200 dark:border-slate-800"
              />
            ) : signedUrl && (cert.file_type === 'PNG' || cert.file_type === 'JPG') ? (
              <img
                src={signedUrl}
                alt={cert.title}
                className="max-h-[520px] w-full rounded-lg border border-slate-200 object-contain bg-slate-100 dark:border-slate-800 dark:bg-slate-950"
              />
            ) : (
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-800">
                <FileText className="h-10 w-10 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  No document attached to this certificate.
                </p>
              </div>
            )}

            {cert.description && (
              <div className="mt-5">
                <h4 className="text-sm font-semibold text-ink">
                  Description
                </h4>
                <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">
                  {cert.description}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Metadata Sidebar */}
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <MetaRow label="Credential ID" value={cert.credential_id || '—'} />
            <MetaRow label="Type" value={CREDENTIAL_TYPE_LABELS[cert.credential_type]} />
            <MetaRow label="Issue date" value={formatDate(cert.issue_date)} />
            <MetaRow label="Expiry date" value={formatDate(cert.expiry_date)} />
            <MetaRow label="Metadata source" value={cert.metadata_source === 'ai' ? 'AI Assisted' : 'Manual'} />
            <MetaRow label="File type" value={cert.file_type || '—'} />
            <MetaRow label="File size" value={formatBytes(cert.file_size_bytes)} />
            <MetaRow label="Added on" value={formatDate(cert.created_at)} />

            {cert.credential_url && (
              <div className="pt-2">
                <a
                  href={cert.credential_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rule bg-wash px-3 py-2 text-xs font-medium text-ink hover:bg-indigo-100"
                >
                  Open verification URL
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CertificateFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialCertificate={cert}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['certificate', id] });
          void queryClient.invalidateQueries({ queryKey: ['certificates'] });
        }}
      />
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2.5 last:border-0 dark:border-slate-800">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-900 dark:text-slate-100 break-all">
        {value}
      </span>
    </div>
  );
}
