/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** `web` (default) or `desktop`. Set by the build scripts, not by hand. */
  readonly VITE_APP_TARGET?: 'web' | 'desktop';
  /** Public website origin used in auth emails sent from the desktop app. */
  readonly VITE_PUBLIC_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
