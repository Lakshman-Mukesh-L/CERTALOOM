import type { SupabaseClient } from '@supabase/supabase-js';
import type { DesktopDownloadResponse, InstallerPlatform } from '@certaloom/shared';
import { AppError } from '@certaloom/shared';
import { normalizeError } from '../client.js';

/**
 * Asks the `desktop-download` Edge Function for a short-lived installer link.
 * The function checks the caller's session server-side; this call fails without one.
 * Signing in only gates the download: a downloaded installer can still be shared,
 * which is why the desktop app itself requires sign-in before showing any data.
 */
export async function requestDesktopDownload(
  client: SupabaseClient,
  platform: InstallerPlatform = 'windows'
): Promise<DesktopDownloadResponse> {
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session) {
    throw new AppError('Sign in to download CERTALOOM Desktop.', 'AUTH_REQUIRED', 401);
  }

  const { data, error } = await client.functions.invoke<DesktopDownloadResponse>('desktop-download', {
    body: { platform },
  });

  if (error) throw normalizeError(error, 'The download could not be prepared. Try again in a moment.');
  if (!data || (data.status !== 'ok' && data.status !== 'unavailable')) {
    throw new AppError('The download service returned an unexpected response.', 'BAD_RESPONSE', 502);
  }
  return data;
}
