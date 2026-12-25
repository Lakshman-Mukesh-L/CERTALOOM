import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@certaloom/shared';

/**
 * Where the auth session is persisted. The web app uses the browser default (localStorage).
 * The desktop app passes an adapter backed by the OS keychain (see apps/web/src/platform).
 */
export interface AuthStorageAdapter {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  /** Session store. Omit to use the browser default. */
  storage?: AuthStorageAdapter;
  /**
   * Whether to read a session from the URL (email confirmation and recovery links).
   * True on the web; false in the desktop app, which never receives auth redirects.
   */
  detectSessionInUrl?: boolean;
}

let cachedClient: SupabaseClient | null = null;

export function createCertaloomClient(config: SupabaseConfig): SupabaseClient {
  if (!config.url || !config.anonKey) {
    throw new AppError(
      'Supabase URL and publishable/anon key are required.',
      'CONFIG_MISSING',
      500
    );
  }

  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: config.detectSessionInUrl ?? true,
      ...(config.storage ? { storage: config.storage } : {}),
    },
  });
}

export function initSupabaseClient(config: SupabaseConfig): SupabaseClient {
  cachedClient = createCertaloomClient(config);
  return cachedClient;
}

export function getSupabaseClient(): SupabaseClient {
  if (!cachedClient) {
    throw new AppError(
      'Supabase client has not been initialized. Call initSupabaseClient() first.',
      'CLIENT_NOT_INITIALIZED',
      500
    );
  }
  return cachedClient;
}

export function normalizeError(error: unknown, fallback = 'An unexpected error occurred.'): AppError {
  if (error instanceof AppError) return error;

  if (error && typeof error === 'object') {
    const err = error as { message?: string; code?: string; status?: number };
    const message = err.message ?? fallback;
    const code = err.code ?? 'SUPABASE_ERROR';
    const status = err.status ?? 400;
    return new AppError(message, code, status, error);
  }

  if (typeof error === 'string') {
    return new AppError(error, 'UNKNOWN_ERROR', 500);
  }

  return new AppError(fallback, 'UNKNOWN_ERROR', 500, error);
}
