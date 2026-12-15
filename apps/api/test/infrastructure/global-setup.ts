import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { assertTestDatabaseUrl } from './test-database-config.js';

export default async function globalSetup(): Promise<void> {
  assertTestDatabaseUrl();

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('Test DATABASE_URL was not initialized');
  }

  console.log('\nApplying pending test database migrations...\n');

  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: resolve(process.cwd()),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
    },
    stdio: 'inherit',
  });
}
