import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createKnowledgeArticleFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { KnowledgeResolver } from '../src/modules/knowledge/knowledge.resolver.js';
import { KnowledgeService } from '../src/modules/knowledge/knowledge.service.js';

interface TestContext {
  req: Request;
}

function createContext(cookieHeader?: string): TestContext {
  return {
    req: {
      headers: { cookie: cookieHeader },
    } as Request,
  };
}

describe('KnowledgeResolver', () => {
  const sessionsService = new SessionsService(prisma);
  const knowledgeService = new KnowledgeService(prisma);
  const resolver = new KnowledgeResolver(knowledgeService, sessionsService);

  async function createAuthenticatedContext() {
    const seller = await createBusinessFixture();

    const { sessionToken } = await sessionsService.create({
      type: 'business',
      userId: seller.id,
    });

    return {
      seller,
      context: createContext(`${SESSION_COOKIE_NAME}=${sessionToken}`),
    };
  }

  describe('knowledgeArticles', () => {
    it('should require a valid business session', async () => {
      await expect(
        resolver.knowledgeArticles(createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      await expect(
        resolver.knowledgeArticles(
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should list articles for the authenticated business only', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const anotherSeller = await createBusinessFixture();

      const article = await createKnowledgeArticleFixture(seller.store!.id);

      await createKnowledgeArticleFixture(anotherSeller.store!.id);

      const result = await resolver.knowledgeArticles(context);

      expect(result.map((item) => item.id)).toEqual([article.id]);
    });
  });

  describe('knowledgeArticle', () => {
    it('should require a valid business session', async () => {
      await expect(
        resolver.knowledgeArticle('article-id', createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      await expect(
        resolver.knowledgeArticle(
          'article-id',
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should find an article for the authenticated business', async () => {
      const { seller, context } = await createAuthenticatedContext();

      const article = await createKnowledgeArticleFixture(
        seller.store!.id,
        null,
        {
          title: 'Returns',
          content: 'Return details',
        },
      );

      const result = await resolver.knowledgeArticle(article.id, context);

      expect(result).toMatchObject({
        id: article.id,
        title: 'Returns',
        content: 'Return details',
      });
    });

    it('should not return an article owned by another business', async () => {
      const { context } = await createAuthenticatedContext();
      const anotherSeller = await createBusinessFixture();

      const article = await createKnowledgeArticleFixture(
        anotherSeller.store!.id,
      );

      await expect(
        resolver.knowledgeArticle(article.id, context),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('createKnowledgeArticle', () => {
    it('should require a valid business session to create an article', async () => {
      await expect(
        resolver.createKnowledgeArticle(
          { title: 'Returns', content: 'Return details' },
          createContext(),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should create an article for the authenticated business', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const input = {
        title: 'Returns',
        content: 'Return details',
        productId: product.id,
      };

      const result = await resolver.createKnowledgeArticle(input, context);

      expect(result).toMatchObject({
        storeId: seller.store!.id,
        title: 'Returns',
        content: 'Return details',
        productId: product.id,
      });

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: result.id },
      });

      expect(savedArticle?.storeId).toBe(seller.store!.id);
    });
  });

  describe('updateKnowledgeArticle', () => {
    it('should require a valid business session', async () => {
      await expect(
        resolver.updateKnowledgeArticle(
          'article-id',
          { title: 'Updated returns' },
          createContext(),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should update an article for the authenticated business', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const article = await createKnowledgeArticleFixture(seller.store!.id);

      const input = {
        title: 'Updated returns',
        content: 'Updated details',
      };

      const result = await resolver.updateKnowledgeArticle(
        article.id,
        input,
        context,
      );

      expect(result).toMatchObject({
        id: article.id,
        title: 'Updated returns',
        content: 'Updated details',
      });

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
      });

      expect(savedArticle?.title).toBe('Updated returns');
      expect(savedArticle?.content).toBe('Updated details');
    });
  });

  describe('deleteKnowledgeArticle', () => {
    it('should require a valid business session to delete an article', async () => {
      await expect(
        resolver.deleteKnowledgeArticle('article-id', createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should delete an article for the authenticated business', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const article = await createKnowledgeArticleFixture(seller.store!.id);

      await expect(
        resolver.deleteKnowledgeArticle(article.id, context),
      ).resolves.toBe(true);

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: article.id },
        }),
      ).toBeNull();
    });
  });

  describe('productName', () => {
    it('should resolve the related product name', async () => {
      const { seller } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const article = await createKnowledgeArticleFixture(
        seller.store!.id,
        product.id,
      );

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
        include: { product: { select: { name: true } } },
      });

      expect(resolver.productName(savedArticle!)).toBe('CloudScale');
      expect(
        resolver.productName({ ...savedArticle!, product: null }),
      ).toBeNull();
    });
  });
});
