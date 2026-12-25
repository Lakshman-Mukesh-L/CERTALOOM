// desktop-download: returns a short-lived link to the latest desktop installer.
//
// Security model
// - The caller must be signed in. The gateway verifies the JWT (verify_jwt = true) and the
//   function checks it again with auth.getUser() before doing anything.
// - Installers live in the private `installers` bucket, which has no client policies.
//   Only this function, using the service role on the server, can read it.
// - The service-role key is read from the function's environment and never leaves the server.
// - Links expire after INSTALLER_URL_TTL_SECONDS. A downloaded file can still be shared, so
//   the desktop app itself requires sign-in before loading any data.
// - Nothing about the user is logged.
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  INSTALLER_PLATFORMS,
  INSTALLER_URL_TTL_SECONDS,
  parseInstallerVersion,
  pickLatestInstaller,
  type DesktopDownloadResponse,
  type InstallerPlatform,
} from './installers.ts';

const BUCKET = 'installers';

const allowedOrigins = (Deno.env.get('DOWNLOAD_ALLOWED_ORIGINS') ??
  'https://certaloom.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(origin: string | null): Record<string, string> {
  const allow = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: 'Service not configured' }, 500, origin);

  // 1. Who is asking? Reject anything without a valid user session.
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Sign in to download CERTALOOM Desktop.' }, 401, origin);
  const userClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'Your session has expired. Sign in again.' }, 401, origin);

  // 2. Which platform?
  let platform: InstallerPlatform = 'windows';
  try {
    const body = await req.json().catch(() => ({}));
    if (body && typeof body.platform === 'string') {
      if (!(INSTALLER_PLATFORMS as readonly string[]).includes(body.platform)) {
        return json({ error: 'Unknown platform.' }, 400, origin);
      }
      platform = body.platform as InstallerPlatform;
    }
  } catch {
    return json({ error: 'Invalid request.' }, 400, origin);
  }

  // 3. Find the newest published installer, server-side.
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: objects, error: listError } = await admin.storage
    .from(BUCKET)
    .list(platform, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
  if (listError) return json({ error: 'The download service is unavailable.' }, 503, origin);

  const latest = pickLatestInstaller(
    (objects ?? []).map((o) => ({
      name: o.name,
      created_at: o.created_at ?? null,
      size: (o.metadata as { size?: number } | null)?.size ?? null,
    })),
    platform
  );

  if (!latest) {
    const body: DesktopDownloadResponse = {
      status: 'unavailable',
      platform,
      message: 'Check back soon.',
    };
    return json(body, 200, origin);
  }

  const path = `${platform}/${latest.name}`;

  // Optional integrity sidecar: <file>.sha256 containing the hex digest.
  let sha256: string | null = null;
  const sidecar = await admin.storage.from(BUCKET).download(`${path}.sha256`);
  if (!sidecar.error && sidecar.data) {
    const text = (await sidecar.data.text()).trim().split(/\s+/)[0];
    if (/^[a-f0-9]{64}$/i.test(text)) sha256 = text.toLowerCase();
  }

  const { data: signed, error: signError } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(path, INSTALLER_URL_TTL_SECONDS, { download: latest.name });
  if (signError || !signed?.signedUrl) return json({ error: 'The download could not be prepared.' }, 503, origin);

  const body: DesktopDownloadResponse = {
    status: 'ok',
    release: {
      platform,
      fileName: latest.name,
      version: parseInstallerVersion(latest.name),
      sizeBytes: latest.size ?? null,
      publishedAt: latest.created_at ?? null,
      sha256,
      url: signed.signedUrl,
      expiresInSeconds: INSTALLER_URL_TTL_SECONDS,
    },
  };
  return json(body, 200, origin);
});
