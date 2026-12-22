import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
  resolve: {
    alias: {
      '@certaloom/shared': path.resolve(__dirname, 'packages/shared/src'),
      '@certaloom/services': path.resolve(__dirname, 'packages/services/src'),
    },
  },
});
