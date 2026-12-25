import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createCertaloomClient, requestDesktopDownload } from '@certaloom/services';

function mockClient(session: unknown, invokeResult: { data: unknown; error: unknown }) {
  const invoke = vi.fn().mockResolvedValue(invokeResult);
  const client = {
    auth: { getSession: vi.fn().mockResolvedValue({ data: { session } }) },
    functions: { invoke },
  } as unknown as SupabaseClient;
  return { client, invoke };
}

describe('Desktop download authorization (client side)', () => {
  it('refuses to ask for a link without a session', async () => {
    const { client, invoke } = mockClient(null, { data: null, error: null });
    await expect(requestDesktopDownload(client)).rejects.toMatchObject({ code: 'AUTH_REQUIRED' });
    expect(invoke).not.toHaveBeenCalled();
  });

  it('asks the server-side function for the requested platform when signed in', async () => {
    const release = {
      platform: 'windows',
      fileName: 'CERTALOOM_1.0.0_x64-setup.exe',
      version: '1.0.0',
      sizeBytes: 9_000_000,
      publishedAt: '2026-12-25T00:00:00Z',
      sha256: null,
      url: 'https://secdqrqshfjfadtutafm.supabase.co/storage/v1/object/sign/installers/windows/x?token=t',
      expiresInSeconds: 60,
    };
    const { client, invoke } = mockClient({ access_token: 't' }, { data: { status: 'ok', release }, error: null });
    const result = await requestDesktopDownload(client, 'windows');
    expect(invoke).toHaveBeenCalledWith('desktop-download', { body: { platform: 'windows' } });
    expect(result).toEqual({ status: 'ok', release });
  });

  it('passes through "nothing published yet" without failing', async () => {
    const body = { status: 'unavailable', platform: 'windows', message: 'Check back soon.' };
    const { client } = mockClient({ access_token: 't' }, { data: body, error: null });
    await expect(requestDesktopDownload(client)).resolves.toEqual(body);
  });

  it('turns server errors and malformed answers into readable errors', async () => {
    const failing = mockClient({ access_token: 't' }, { data: null, error: { message: 'Function failed', status: 503 } });
    await expect(requestDesktopDownload(failing.client)).rejects.toMatchObject({ message: 'Function failed' });

    const weird = mockClient({ access_token: 't' }, { data: { hello: 'world' }, error: null });
    await expect(requestDesktopDownload(weird.client)).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });
});

describe('Shared Supabase client for web and desktop', () => {
  it('uses the injected session store (desktop keychain) under the standard Supabase key', async () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: vi.fn(async (k: string) => store.get(k) ?? null),
      setItem: vi.fn(async (k: string, v: string) => void store.set(k, v)),
      removeItem: vi.fn(async (k: string) => void store.delete(k)),
    };
    const client = createCertaloomClient({
      url: 'https://secdqrqshfjfadtutafm.supabase.co',
      anonKey: 'sb_publishable_test',
      storage,
      detectSessionInUrl: false,
    });

    const { data } = await client.auth.getSession();
    expect(data.session).toBeNull();
    expect(storage.getItem).toHaveBeenCalledWith('sb-secdqrqshfjfadtutafm-auth-token');
  });

  it('still requires a URL and key', () => {
    expect(() => createCertaloomClient({ url: '', anonKey: '' })).toThrow(/required/);
  });
});
