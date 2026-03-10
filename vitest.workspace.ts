import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'api',
      environment: 'node',
      include: ['src/**/*.test.ts'],
      globals: true,
    },
  },
  {
    test: {
      name: 'ui',
      root: './web',
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      globals: true,
      setupFiles: ['./vitest.setup.ts'],
    },
  },
]);
