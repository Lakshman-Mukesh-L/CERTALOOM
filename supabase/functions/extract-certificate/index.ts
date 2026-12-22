// CERTALOOM Phase 01 — Supabase Edge Function: extract-certificate
// Provider-independent AI extraction boundary.
// Provider API keys live ONLY in Supabase Edge Function secrets — never in frontend code.

// Deno runtime interface so this Edge Function passes typecheck both in Deno
// and in standard TypeScript editors without requiring the Deno extension.
interface DenoRuntime {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
}

const denoRuntime = (globalThis as unknown as { Deno: DenoRuntime }).Deno;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CertificateMetadata {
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

function emptyMetadata(): CertificateMetadata {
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

function parseLocally(text: string): CertificateMetadata {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return emptyMetadata();

  const titleMatch = cleaned.match(
    /(?:certificate\s+of\s+(?:completion|achievement|excellence)|certified\s+in|course:?|title:?)\s*[:\-]?\s*([^\n]{3,120})/i
  );
  const issuerMatch = cleaned.match(
    /(?:issued\s+by|issuer|organization|offered\s+by)\s*[:\-]?\s*([^\n]{2,100})/i
  );
  const recipientMatch = cleaned.match(
    /(?:awarded\s+to|presented\s+to|recipient|certifies\s+that)\s*[:\-]?\s*([A-Z][A-Za-z .'-]{1,80})/i
  );
  const idMatch = cleaned.match(
    /(?:credential\s*id|certificate\s*id|cert\s*id|id\s*no\.?)\s*[:\-#]?\s*([A-Za-z0-9\-_/]{4,60})/i
  );
  const urlMatch = cleaned.match(/(https?:\/\/[^\s<>"{}|\\^`[\]]+)/i);

  const issueMatch = cleaned.match(
    /(?:issue\s*date|issued\s*on|date\s*of\s*issue|completed\s*on)[ \t]*[:\-]?[ \t]*([A-Za-z0-9,/\- \t]{6,24})/i
  );
  const expiryMatch = cleaned.match(
    /(?:expir(?:y|ation|es)\s*(?:date|on)?|valid\s*(?:until|through))[ \t]*[:\-]?[ \t]*([A-Za-z0-9,/\- \t]{6,24})/i
  );

  const toIso = (raw?: string): string | null => {
    if (!raw) return null;
    const d = new Date(raw.trim());
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  };

  const title = titleMatch?.[1]?.trim() ?? null;
  const issuer = issuerMatch?.[1]?.trim() ?? null;
  const recipientName = recipientMatch?.[1]?.trim() ?? null;
  const credentialId = idMatch?.[1]?.trim() ?? null;
  const issueDate = toIso(issueMatch?.[1]);
  const expiryDate = toIso(expiryMatch?.[1]);
  const credentialUrl = urlMatch?.[1]?.replace(/[.,;)]$/, '') ?? null;

  const found = [title, issuer, recipientName, credentialId, issueDate, credentialUrl].filter(
    Boolean
  ).length;

  return {
    title,
    issuer,
    recipientName,
    credentialId,
    issueDate,
    expiryDate,
    credentialUrl,
    suggestedCategory: null,
    confidence: Number((Math.min(found / 6, 1) * 0.8).toFixed(2)),
  };
}

denoRuntime.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Authorization header required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text : '';

    if (!text.trim()) {
      return new Response(JSON.stringify({ error: 'Document text is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (text.length > 50000) {
      return new Response(JSON.stringify({ error: 'Document text exceeds maximum length' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const provider = denoRuntime.env.get('AI_PROVIDER') ?? 'local';
    const apiKey = denoRuntime.env.get('AI_API_KEY');
    const model = denoRuntime.env.get('AI_MODEL') ?? 'gpt-4o-mini';

    // When an external OpenAI-compatible provider key is configured, call it server-side.
    if (provider === 'openai' && apiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'Extract certificate metadata as strict JSON with keys: title, issuer, recipientName, credentialId, issueDate (YYYY-MM-DD or null), expiryDate (YYYY-MM-DD or null), credentialUrl, suggestedCategory, confidence (0..1). NEVER invent missing values; set unknown fields to null.',
            },
            { role: 'user', content: text },
          ],
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const content = result.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return new Response(
            JSON.stringify({ metadata: parsed, provider: 'openai', model }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Safe deterministic fallback (does not retain document text)
    const metadata = parseLocally(text);
    return new Response(
      JSON.stringify({
        metadata,
        provider: 'edge-heuristic',
        model: 'deterministic-v1',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (_err) {
    return new Response(
      JSON.stringify({ error: 'Unable to process extraction request' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
