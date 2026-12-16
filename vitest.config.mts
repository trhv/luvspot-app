import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@luvspot/shared': path.resolve(import.meta.dirname, 'packages/shared/index.ts'),
      '@': path.resolve(import.meta.dirname, 'apps/mobile'),
    },
  },
  test: {
    environment: 'node',
    include: [
      'packages/shared/__tests__/**/*.test.ts',
      'apps/mobile/__tests__/**/*.test.ts',
      'backend/functions/__tests__/**/*.test.ts',
    ],
    clearMocks: true,
    restoreMocks: true,
  },
});
