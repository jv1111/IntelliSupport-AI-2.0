import { afterAll, afterEach, beforeAll } from 'vitest';

import {
  assertTestDatabaseUrl,
  resolveTestDatabaseUrl,
} from './test-database-config.js';

import { clearTestDatabase, prisma } from './test-database.js';

const testDatabaseUrl = resolveTestDatabaseUrl();

process.env.TEST_DATABASE_URL = testDatabaseUrl;
process.env.DATABASE_URL = testDatabaseUrl;

beforeAll(async () => {
  assertTestDatabaseUrl();

  await prisma.$connect();

  const [database] = await prisma.$queryRaw<{ databaseName: string }[]>`
    SELECT current_database() AS "databaseName"
  `;

  if (database?.databaseName !== 'intellisupport_ai_test') {
    throw new Error(
      `Unsafe test database connection: ${database?.databaseName}`,
    );
  }
});

afterEach(async () => {
  await clearTestDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});
