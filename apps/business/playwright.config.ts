import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:3000';
const graphqlURL = 'http://127.0.0.1:3002/graphql';
const graphqlHealthURL = `${graphqlURL}?query=%7B__typename%7D`;

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
  },
  webServer: [
    {
      command:
        'pnpm --filter @intellisupport/validations build && pnpm --filter api start:dev',
      url: graphqlHealthURL,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { PORT: '3002' },
    },
    {
      command: 'pnpm exec next dev --hostname localhost --port 3000',
      url: `${baseURL}/auth`,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { GRAPHQL_API_URL: graphqlURL },
    },
  ],
});
