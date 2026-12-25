import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// `vite build` produces the public website (dist/).
// `vite build --mode desktop` produces the desktop app's frontend (dist-desktop/), loaded by Tauri.
export default defineConfig(({ mode }) => {
  const desktop = mode === 'desktop';
  return {
    plugins: [react()],
    // Tauri dev server expects a fixed port and must not be hidden behind other output.
    clearScreen: !desktop,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        // Point straight at package sources. Workspace symlinks under node_modules break when the
        // repository sits in a OneDrive-synced folder on Windows; these aliases avoid them.
        '@certaloom/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
        '@certaloom/services': path.resolve(__dirname, '../../packages/services/src/index.ts'),
        '@certaloom/ui': path.resolve(__dirname, '../../packages/ui/src/index.ts'),
      },
    },
    server: {
      port: desktop ? 1420 : 5173,
      strictPort: desktop,
    },
    build: {
      outDir: desktop ? 'dist-desktop' : 'dist',
      emptyOutDir: true,
      // Source maps help debug the website; the desktop bundle ships without them.
      sourcemap: !desktop,
      // Tauri's WebView2 (Windows) and WebKitGTK/WKWebView support modern syntax.
      target: desktop ? ['es2021', 'chrome105', 'safari15'] : 'modules',
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'query-vendor': ['@tanstack/react-query'],
            'supabase-vendor': ['@supabase/supabase-js'],
            'icons-vendor': ['lucide-react'],
          },
        },
      },
    },
  };
});
