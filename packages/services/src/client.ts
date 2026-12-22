import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@certaloom/shared';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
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
      detectSessionInUrl: true,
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
