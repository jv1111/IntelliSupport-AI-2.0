import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TEST_DATABASE = 'intellisupport_ai_test';
const DEVELOPMENT_DATABASE = 'intellisupport_ai';

function validateLocalPostgresUrl(
  value: string,
  expectedDatabase: string,
): URL {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error('Invalid PostgreSQL test database URL');
  }

  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('The API test database must use PostgreSQL');
  }

  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
    throw new Error(
      `Refusing non-local API test database host: ${url.hostname}`,
    );
  }

  const databaseName = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

  if (databaseName !== expectedDatabase) {
    throw new Error(
      `Expected database "${expectedDatabase}", received "${databaseName}".`,
    );
  }

  return url;
}

function readDevelopmentDatabaseUrl(): string {
  const envPath = resolve(process.cwd(), '.env');

  let content: string;

  try {
    content = readFileSync(envPath, 'utf8');
  } catch {
    throw new Error(
      'Cannot locate apps/api/.env. Configure TEST_DATABASE_URL explicitly.',
    );
  }

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*?)\s*$/);

    if (!match) {
      continue;
    }

    const value = match[1].replace(/^(['"])(.*)\1$/, '$2');

    if (value) {
      return value;
    }
  }

  throw new Error('DATABASE_URL is missing from apps/api/.env');
}

export function resolveTestDatabaseUrl(): string {
  const explicitTestUrl = process.env.TEST_DATABASE_URL;

  if (explicitTestUrl) {
    return validateLocalPostgresUrl(explicitTestUrl, TEST_DATABASE).toString();
  }

  if (process.env.DATABASE_URL) {
    return validateLocalPostgresUrl(
      process.env.DATABASE_URL,
      TEST_DATABASE,
    ).toString();
  }

  const developmentUrl = validateLocalPostgresUrl(
    readDevelopmentDatabaseUrl(),
    DEVELOPMENT_DATABASE,
  );

  developmentUrl.pathname = `/${TEST_DATABASE}`;

  return developmentUrl.toString();
}

export function assertTestDatabaseUrl(): void {
  validateLocalPostgresUrl(process.env.DATABASE_URL ?? '', TEST_DATABASE);
}
