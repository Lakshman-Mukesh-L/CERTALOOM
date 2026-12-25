import { initSupabaseClient } from '@certaloom/services';
import { IS_DESKTOP, createAuthStorage } from '../platform';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// One client, one Supabase project, for both the website and the desktop app.
// Only the publishable key is ever bundled; the service-role key never leaves the server.
export const supabase = initSupabaseClient({
  url: supabaseUrl ?? 'https://placeholder.supabase.co',
  anonKey: supabaseAnonKey ?? 'placeholder-anon-key',
  storage: createAuthStorage(),
  detectSessionInUrl: !IS_DESKTOP,
});
