import { randomUUID } from 'node:crypto';
import { prisma } from './test-database.js';

function uniqueSuffix(): string {
  return randomUUID().replaceAll('-', '');
}

export async function createBusinessFixture(
  overrides: {
    username?: string;
    storeName?: string;
    passwordHash?: string;
  } = {},
) {
  const suffix = uniqueSuffix();

  return prisma.userBusiness.create({
    data: {
      username: overrides.username ?? `test_${suffix}`,
      passwordHash: overrides.passwordHash ?? 'test-password-hash',
      store: {
        create: {
          name: overrides.storeName ?? `Test Store ${suffix}`,
        },
      },
    },
    include: {
      store: true,
    },
  });
}

export async function createProductFixture(
  storeId: string,
  overrides: {
    name?: string;
    description?: string;
    sku?: string | null;
    price?: number | null;
    organization?: string | null;
  } = {},
) {
  const suffix = uniqueSuffix();

  return prisma.product.create({
    data: {
      storeId,
      name: overrides.name ?? `Test Product ${suffix}`,
      description: overrides.description ?? 'Database-backed test product',
      sku: overrides.sku ?? null,
      price: overrides.price ?? null,
      organization: overrides.organization ?? null,
    },
  });
}

export async function createKnowledgeArticleFixture(
  storeId: string,
  productId: string | null = null,
  overrides: {
    title?: string;
    topic?: string;
    content?: string;
  } = {},
) {
  const suffix = uniqueSuffix();

  return prisma.knowledgeArticle.create({
    data: {
      storeId,
      productId,
      title: overrides.title ?? `Test Article ${suffix}`,
      topic: overrides.topic ?? 'General Guide',
      content: overrides.content ?? 'Database-backed test article content.',
    },
  });
}

export async function createBotReplyConfigurationFixture(
  storeId: string,
  productId: string,
) {
  return prisma.botReplyConfiguration.create({
    data: {
      storeId,
      productId,
    },
  });
}

export async function createConversationFixture(
  storeId: string,
  productId: string | null = null,
  overrides: {
    subject?: string;
    playgroundKey?: string | null;
  } = {},
) {
  return prisma.conversation.create({
    data: {
      storeId,
      productId,
      subject: overrides.subject ?? 'Test conversation',
      playgroundKey: overrides.playgroundKey ?? null,
    },
  });
}
