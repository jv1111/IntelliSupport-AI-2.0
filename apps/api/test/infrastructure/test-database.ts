import { PrismaService } from '../../src/prisma/prisma.service.js';
import { assertTestDatabaseUrl } from './test-database-config.js';

assertTestDatabaseUrl();

export const prisma = new PrismaService();

export async function clearTestDatabase(): Promise<void> {
  assertTestDatabaseUrl();

  await prisma.$executeRaw`
    TRUNCATE TABLE
      "conversation_message",
      "conversation",
      "bot_reply_follow_up",
      "bot_reply_message",
      "bot_reply_configuration",
      "bot_setting",
      "knowledge_article",
      "product",
      "store",
      "sessions",
      "user_business"
    RESTART IDENTITY CASCADE
  `;
}
