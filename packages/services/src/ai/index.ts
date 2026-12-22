import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_CERTIFICATE_CATEGORIES,
  certificateMetadataSchema,
  type AIExtractionResult,
  type AIService,
  type CertificateMetadata,
} from '@certaloom/shared';

const CATEGORY_KEYWORDS: Array<{ category: string; keywords: string[] }> = [
  { category: 'Artificial Intelligence', keywords: ['artificial intelligence', 'generative ai', 'llm', 'prompt engineering', 'openai', 'gemini', 'ai '] },
  { category: 'Machine Learning', keywords: ['machine learning', 'deep learning', 'neural network', 'tensorflow', 'pytorch', 'mlops', 'nlp'] },
  { category: 'Data Science', keywords: ['data science', 'analytics', 'tableau', 'power bi', 'pandas', 'statistics', 'data analyst', 'data engineer'] },
  { category: 'Cloud Computing', keywords: ['aws', 'azure', 'google cloud', 'gcp', 'kubernetes', 'docker', 'cloud', 'devops', 'terraform'] },
  { category: 'Cybersecurity', keywords: ['cybersecurity', 'security', 'cissp', 'comptia security', 'ethical hacking', 'penetration', 'soc', 'infosec'] },
  { category: 'Software Development', keywords: ['software', 'developer', 'react', 'typescript', 'javascript', 'python', 'java', 'full stack', 'backend', 'frontend'] },
  { category: 'Database Management', keywords: ['sql', 'postgres', 'postgresql', 'mongodb', 'database', 'mysql', 'oracle', 'redis'] },
  { category: 'Networking', keywords: ['cisco', 'ccna', 'network', 'tcp/ip', 'routing', 'switching', 'wireshark'] },
  { category: 'Design', keywords: ['ui/ux', 'ux design', 'figma', 'product design', 'graphic design', 'design', 'accessibility'] },
  { category: 'Business', keywords: ['project management', 'pmp', 'scrum', 'agile', 'mba', 'leadership', 'business', 'product management'] },
];

const KNOWN_ISSUERS = [
  'Amazon Web Services',
  'AWS',
  'Google Cloud',
  'Google',
  'Microsoft',
  'Coursera',
  'edX',
  'Udemy',
  'Meta',
  'IBM',
  'Cisco',
  'CompTIA',
  'Oracle',
  'DeepLearning.AI',
  'LinkedIn Learning',
  'HashiCorp',
  'Cloud Native Computing Foundation',
  'Linux Foundation',
  'PMI',
];

function extractIsoDate(text: string, labelPattern: RegExp): string | null {
  const match = text.match(labelPattern);
  if (!match?.[1]) return null;
  const raw = match[1].trim();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

export function inferCategoryFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.category;
    }
  }
  return null;
}

/**
 * Provider-independent local heuristic extractor used as a safe fallback
 * when no external AI provider is configured or the user declines external processing.
 * Strictly leaves unknown fields as null — never invents data.
 */
export function parseCertificateTextLocally(documentText: string): CertificateMetadata {
  const cleaned = documentText.replace(/\r\n/g, '\n').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      title: null,
      issuer: null,
      recipientName: null,
      credentialId: null,
      issueDate: null,
      expiryDate: null,
      credentialUrl: null,
      suggestedCategory: null,
      confidence: 0,
    };
  }

  let title: string | null = null;
  const titleMatch = cleaned.match(
    /(?:certificate\s+of\s+(?:completion|achievement|excellence)|certified\s+in|course:?|title:?)\s*[:\-]?\s*([^\n]{3,120})/i
  );
  if (titleMatch?.[1]) {
    title = titleMatch[1].trim();
  }

  let issuer: string | null = null;
  const issuerMatch = cleaned.match(/(?:issued\s+by|issuer|organization|offered\s+by)\s*[:\-]?\s*([^\n]{2,100})/i);
  if (issuerMatch?.[1]) {
    issuer = issuerMatch[1].trim();
  } else {
    issuer = KNOWN_ISSUERS.find((name) => cleaned.toLowerCase().includes(name.toLowerCase())) ?? null;
  }

  let recipientName: string | null = null;
  const recipientMatch = cleaned.match(
    /(?:awarded\s+to|presented\s+to|recipient|certifies\s+that|this\s+is\s+to\s+certify\s+that)\s*[:\-]?\s*([A-Z][A-Za-z .'-]{1,80})/i
  );
  if (recipientMatch?.[1]) {
    recipientName = recipientMatch[1].replace(/\s+(?:has|for|on|in)$/i, '').trim();
  }

  let credentialId: string | null = null;
  const idMatch = cleaned.match(/(?:credential\s*id|certificate\s*id|cert\s*id|id\s*no\.?)\s*[:\-#]?\s*([A-Za-z0-9\-_/]{4,60})/i);
  if (idMatch?.[1]) {
    credentialId = idMatch[1].trim();
  }

  const issueDate = extractIsoDate(
    cleaned,
    /(?:issue\s*date|issued\s*on|date\s*of\s*issue|completed\s*on|date)[ \t]*[:\-]?[ \t]*([A-Za-z0-9,/\- \t]{6,24})/i
  );
  const expiryDate = extractIsoDate(
    cleaned,
    /(?:expir(?:y|ation|es)\s*(?:date|on)?|valid\s*(?:until|through))[ \t]*[:\-]?[ \t]*([A-Za-z0-9,/\- \t]{6,24})/i
  );

  let credentialUrl: string | null = null;
  const urlMatch = cleaned.match(/(https?:\/\/[^\s<>"{}|\\^`[\]]+)/i);
  if (urlMatch?.[1]) {
    credentialUrl = urlMatch[1].replace(/[.,;)]$/, '');
  }

  const suggestedCategory = inferCategoryFromText(`${title ?? ''} ${issuer ?? ''} ${cleaned}`);

  const foundFields = [title, issuer, recipientName, credentialId, issueDate, credentialUrl].filter(
    Boolean
  ).length;
  const confidence = Number((Math.min(foundFields / 6, 1) * 0.85).toFixed(2));

  const candidate: CertificateMetadata = {
    title,
    issuer,
    recipientName,
    credentialId,
    issueDate,
    expiryDate,
    credentialUrl,
    suggestedCategory,
    confidence,
  };

  return certificateMetadataSchema.parse(candidate);
}

export class LocalHeuristicAIService implements AIService {
  async extractCertificateMetadata(documentText: string): Promise<CertificateMetadata> {
    return parseCertificateTextLocally(documentText);
  }

  async categorizeCertificate(metadata: CertificateMetadata): Promise<string> {
    const inferred = inferCategoryFromText(
      `${metadata.title ?? ''} ${metadata.issuer ?? ''} ${metadata.suggestedCategory ?? ''}`
    );
    if (inferred) return inferred;
    return DEFAULT_CERTIFICATE_CATEGORIES[DEFAULT_CERTIFICATE_CATEGORIES.length - 1].name;
  }
}

export class EdgeFunctionAIService implements AIService {
  private readonly client: SupabaseClient;
  private readonly fallback = new LocalHeuristicAIService();

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  async extractMetadataWithTelemetry(documentText: string): Promise<AIExtractionResult> {
    const start = performance.now();
    const warnings: string[] = [];

    try {
      const { data, error } = await this.client.functions.invoke('extract-certificate', {
        body: { text: documentText },
      });

      if (error || !data?.metadata) {
        warnings.push('Edge Function unavailable; used local deterministic parser.');
        const local = await this.fallback.extractCertificateMetadata(documentText);
        return {
          metadata: local,
          provider: 'local-heuristic',
          model: 'deterministic-v1',
          durationMs: Math.round(performance.now() - start),
          warnings,
        };
      }

      const validated = certificateMetadataSchema.parse(data.metadata);
      return {
        metadata: validated,
        provider: String(data.provider ?? 'edge-function'),
        model: String(data.model ?? 'configured-model'),
        durationMs: Math.round(performance.now() - start),
        warnings,
      };
    } catch {
      warnings.push('AI extraction failed safely; fell back to local parser.');
      const local = await this.fallback.extractCertificateMetadata(documentText);
      return {
        metadata: local,
        provider: 'local-heuristic',
        model: 'deterministic-v1',
        durationMs: Math.round(performance.now() - start),
        warnings,
      };
    }
  }

  async extractCertificateMetadata(documentText: string): Promise<CertificateMetadata> {
    const result = await this.extractMetadataWithTelemetry(documentText);
    return result.metadata;
  }

  async categorizeCertificate(metadata: CertificateMetadata): Promise<string> {
    return this.fallback.categorizeCertificate(metadata);
  }
}

export function createAIService(client: SupabaseClient): EdgeFunctionAIService {
  return new EdgeFunctionAIService(client);
}

export async function extractMetadata(
  client: SupabaseClient,
  documentText: string
): Promise<AIExtractionResult> {
  return createAIService(client).extractMetadataWithTelemetry(documentText);
}

export async function categorizeCertificate(
  client: SupabaseClient,
  metadata: CertificateMetadata
): Promise<string> {
  return createAIService(client).categorizeCertificate(metadata);
}
