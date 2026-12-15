import { defineConfig } from 'vitest/config';
import { resolveTestDatabaseUrl } from './test/infrastructure/test-database-config.js';

const testDatabaseUrl = resolveTestDatabaseUrl();

process.env.TEST_DATABASE_URL = testDatabaseUrl;
process.env.DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    setupFiles: ['./test/infrastructure/test-setup.ts'],
    globalSetup: ['./test/infrastructure/global-setup.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
