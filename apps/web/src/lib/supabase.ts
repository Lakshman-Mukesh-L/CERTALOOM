import { initSupabaseClient } from '@certaloom/services';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = initSupabaseClient({
  url: supabaseUrl ?? 'https://placeholder.supabase.co',
  anonKey: supabaseAnonKey ?? 'placeholder-anon-key',
});
