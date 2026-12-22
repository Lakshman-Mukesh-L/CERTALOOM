import type {
  CREDENTIAL_TYPES,
  METADATA_SOURCES,
  THEME_OPTIONS,
  VERIFICATION_STATUSES,
  VISIBILITY_OPTIONS,
} from '../constants/index.js';

export type CredentialType = (typeof CREDENTIAL_TYPES)[number];
export type CertificateVisibility = (typeof VISIBILITY_OPTIONS)[number];
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export type MetadataSource = (typeof METADATA_SOURCES)[number];
export type ThemeOption = (typeof THEME_OPTIONS)[number];
export type CertificateFileType = 'PDF' | 'PNG' | 'JPG';

export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  career_interest: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificateCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  title: string;
  issuer: string;
  description: string | null;
  category: string;
  credential_type: CredentialType;
  credential_id: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  credential_url: string | null;
  file_path: string | null;
  file_type: CertificateFileType | null;
  file_name: string | null;
  file_size_bytes: number | null;
  visibility: CertificateVisibility;
  verification_status: VerificationStatus;
  metadata_source: MetadataSource;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  theme: ThemeOption;
  notifications_enabled: boolean;
  expiry_reminders_enabled: boolean;
  default_visibility: CertificateVisibility;
  preferred_language: string;
  dashboard_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CertificateFilters {
  search?: string;
  category?: string;
  issuer?: string;
  credentialType?: CredentialType | '';
  verificationStatus?: VerificationStatus | '';
  visibility?: CertificateVisibility | '';
  issueDateFrom?: string;
  issueDateTo?: string;
  sortBy?: 'created_at' | 'issue_date' | 'title' | 'issuer';
  sortOrder?: 'asc' | 'desc';
}

export interface CertificateMetadata {
  title: string | null;
  issuer: string | null;
  recipientName: string | null;
  credentialId: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
  suggestedCategory: string | null;
  confidence: number;
}

export interface AIExtractionResult {
  metadata: CertificateMetadata;
  provider: string;
  model: string;
  durationMs: number;
  warnings: string[];
}

export interface AIService {
  extractCertificateMetadata(documentText: string): Promise<CertificateMetadata>;
  categorizeCertificate(metadata: CertificateMetadata): Promise<string>;
}

export interface ServiceResult<T> {
  data: T;
  error: null;
}

export interface ServiceErrorResult {
  data: null;
  error: AppError;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly cause?: unknown;

  constructor(message: string, code = 'UNKNOWN_ERROR', statusCode = 500, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.cause = cause;
  }
}

export interface DashboardStats {
  totalCertificates: number;
  verifiedCount: number;
  expiringSoonCount: number;
  categoriesCount: number;
  byCategory: Array<{ category: string; count: number }>;
  recentCertificates: Certificate[];
  /** Certificates expiring within 60 days, soonest first. */
  expiringSoon: Certificate[];
  recentActivity: AuditLog[];
}
