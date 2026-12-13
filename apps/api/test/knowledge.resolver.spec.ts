import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { KnowledgeResolver } from '../src/modules/knowledge/knowledge.resolver.js';
import type { KnowledgeService } from '../src/modules/knowledge/knowledge.service.js';
import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';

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
  const validate = vi.fn<SessionsService['validate']>();
  const findAll = vi.fn<KnowledgeService['findAll']>();
  const findOne = vi.fn<KnowledgeService['findOne']>();
  const create = vi.fn<KnowledgeService['create']>();
  const update = vi.fn<KnowledgeService['update']>();
  const remove = vi.fn<KnowledgeService['remove']>();

  const resolver = new KnowledgeResolver(
    { findAll, findOne, create, update, remove } as unknown as KnowledgeService,
    { validate } as unknown as SessionsService,
  );

  const user = { id: 'seller-id', username: 'seller' };
  const article = {
    id: 'article-id',
    storeId: 'seller-store',
    title: 'Returns',
    topic: 'Policies',
    content: 'Return details',
    productId: 'product-id',
    product: { name: 'CloudScale' },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const authenticatedContext = () =>
    createContext(`${SESSION_COOKIE_NAME}=session-token`);

  beforeEach(() => {
    validate.mockReset();
    findAll.mockReset();
    findOne.mockReset();
    create.mockReset();
    update.mockReset();
    remove.mockReset();
  });

  describe('knowledgeArticles', () => {
    it('should require a valid business session', async () => {
      await expect(
        resolver.knowledgeArticles(createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      validate.mockResolvedValue(null);

      await expect(
        resolver.knowledgeArticles(
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(findAll).not.toHaveBeenCalled();
    });

    it('should list articles for the authenticated business', async () => {
      validate.mockResolvedValue(user);
      findAll.mockResolvedValue([article]);

      await expect(
        resolver.knowledgeArticles(authenticatedContext()),
      ).resolves.toEqual([article]);

      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findAll).toHaveBeenCalledWith(user.id);
    });
  });

  describe('knowledgeArticle', () => {
    it('should require a valid business session', async () => {
      await expect(
        resolver.knowledgeArticle('article-id', createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      validate.mockResolvedValue(null);

      await expect(
        resolver.knowledgeArticle(
          'article-id',
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(findOne).not.toHaveBeenCalled();
    });

    it('should find an article for the authenticated business', async () => {
      validate.mockResolvedValue(user);
      findOne.mockResolvedValue(article);

      await expect(
        resolver.knowledgeArticle('article-id', authenticatedContext()),
      ).resolves.toEqual(article);

      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findOne).toHaveBeenCalledWith(user.id, 'article-id');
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

      validate.mockResolvedValue(null);

      await expect(
        resolver.createKnowledgeArticle(
          { title: 'Returns', content: 'Return details' },
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should create an article for the authenticated business', async () => {
      const input = {
        title: 'Returns',
        content: 'Return details',
        productId: 'product-id',
      };
      validate.mockResolvedValue(user);
      create.mockResolvedValue(article);

      await expect(
        resolver.createKnowledgeArticle(input, authenticatedContext()),
      ).resolves.toEqual(article);

      expect(validate).toHaveBeenCalledWith('session-token');
      expect(create).toHaveBeenCalledWith(user.id, input);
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

      validate.mockResolvedValue(null);

      await expect(
        resolver.updateKnowledgeArticle(
          'article-id',
          { title: 'Updated returns' },
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(update).not.toHaveBeenCalled();
    });

    it('should update an article for the authenticated business', async () => {
      const input = {
        title: 'Updated returns',
        content: 'Updated details',
      };
      validate.mockResolvedValue(user);
      update.mockResolvedValue({
        ...article,
        ...input,
      });

      await expect(
        resolver.updateKnowledgeArticle(
          'article-id',
          input,
          authenticatedContext(),
        ),
      ).resolves.toEqual({
        ...article,
        ...input,
      });

      expect(validate).toHaveBeenCalledWith('session-token');
      expect(update).toHaveBeenCalledWith(user.id, 'article-id', input);
    });
  });

  describe('deleteKnowledgeArticle', () => {
    it('should require a valid business session to delete an article', async () => {
      await expect(
        resolver.deleteKnowledgeArticle('article-id', createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      validate.mockResolvedValue(null);

      await expect(
        resolver.deleteKnowledgeArticle(
          'article-id',
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(remove).not.toHaveBeenCalled();
    });

    it('should delete an article for the authenticated business', async () => {
      validate.mockResolvedValue(user);
      remove.mockResolvedValue(true);

      await expect(
        resolver.deleteKnowledgeArticle('article-id', authenticatedContext()),
      ).resolves.toBe(true);

      expect(validate).toHaveBeenCalledWith('session-token');
      expect(remove).toHaveBeenCalledWith(user.id, 'article-id');
    });
  });

  describe('productName', () => {
    it('should resolve the related product name', () => {
      expect(resolver.productName(article)).toBe('CloudScale');
      expect(resolver.productName({ ...article, product: null })).toBeNull();
    });
  });
});
