import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./tests/global-setup.ts'],
    // All test files share one test database, so run them one after another.
    fileParallelism: false,
  },
});
