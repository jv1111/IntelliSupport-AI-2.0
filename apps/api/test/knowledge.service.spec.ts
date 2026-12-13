import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { KnowledgeService } from '../src/modules/knowledge/knowledge.service.js';

describe('KnowledgeService', () => {
  const findStore = vi.fn();
  const findMany = vi.fn();
  const findArticle = vi.fn();
  const create = vi.fn();
  const updateMany = vi.fn();
  const deleteMany = vi.fn();
  const findProduct = vi.fn();

  const service = new KnowledgeService({
    store: { findUnique: findStore },
    product: { findFirst: findProduct },
    knowledgeArticle: {
      findMany,
      findFirst: findArticle,
      create,
      updateMany,
      deleteMany,
    },
  } as unknown as PrismaService);

  beforeEach(() => {
    findStore.mockReset();
    findMany.mockReset();
    findArticle.mockReset();
    create.mockReset();
    updateMany.mockReset();
    deleteMany.mockReset();
    findProduct.mockReset();
    findStore.mockResolvedValue({ id: 'seller-store' });
    findProduct.mockResolvedValue({ id: 'seller-product' });
  });

  describe('create', () => {
    it('should create a trimmed article for the authenticated store', async () => {
      const article = {
        id: 'article-id',
        storeId: 'seller-store',
        title: 'Returns',
        topic: 'Policies',
        content: 'Return details',
        productId: 'seller-product',
        product: { name: 'CloudScale' },
      };
      create.mockResolvedValue(article);

      await expect(
        service.create('seller-id', {
          title: ' Returns ',
          topic: ' Policies ',
          content: ' Return details ',
          productId: ' seller-product ',
        }),
      ).resolves.toEqual(article);

      expect(findProduct).toHaveBeenCalledWith({
        where: { id: 'seller-product', storeId: 'seller-store' },
        select: { id: true },
      });
      expect(create).toHaveBeenCalledWith({
        data: {
          storeId: 'seller-store',
          title: 'Returns',
          topic: 'Policies',
          content: 'Return details',
          productId: 'seller-product',
        },
        include: { product: { select: { name: true } } },
      });
    });

    it('should normalize an empty product ID to null', async () => {
      create.mockResolvedValue({ id: 'article-id', productId: null });

      await service.create('seller-id', {
        title: 'Returns',
        content: 'Return details',
        productId: '   ',
      });

      expect(findProduct).not.toHaveBeenCalled();
      expect(create).toHaveBeenCalledWith({
        data: {
          storeId: 'seller-store',
          title: 'Returns',
          topic: '',
          content: 'Return details',
          productId: null,
        },
        include: { product: { select: { name: true } } },
      });
    });

    it('should reject a product owned by another store', async () => {
      findProduct.mockResolvedValue(null);

      await expect(
        service.create('seller-id', {
          title: 'Returns',
          content: 'Return details',
          productId: 'another-store-product',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject an empty title or article body', async () => {
      await expect(
        service.create('seller-id', {
          title: ' ',
          content: 'Return details',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.create('seller-id', {
          title: 'Returns',
          content: ' ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject creation when the authenticated business has no store', async () => {
      findStore.mockResolvedValue(null);

      await expect(
        service.create('seller-id', {
          title: 'Returns',
          content: 'Return details',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list articles only from the authenticated store', async () => {
      findMany.mockResolvedValue([]);

      await service.findAll('seller-id');

      expect(findMany).toHaveBeenCalledWith({
        where: { storeId: 'seller-store' },
        include: { product: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should reject listing when the authenticated business has no store', async () => {
      findStore.mockResolvedValue(null);

      await expect(service.findAll('seller-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should find an article within the authenticated store', async () => {
      const article = {
        id: 'article-id',
        storeId: 'seller-store',
        title: 'Returns',
        content: 'Return details',
        product: { name: 'CloudScale' },
      };
      findArticle.mockResolvedValue(article);

      await expect(service.findOne('seller-id', 'article-id')).resolves.toEqual(
        article,
      );

      expect(findArticle).toHaveBeenCalledWith({
        where: { id: 'article-id', storeId: 'seller-store' },
        include: { product: { select: { name: true } } },
      });
    });

    it('should not return an article owned by another store', async () => {
      findArticle.mockResolvedValue(null);

      await expect(
        service.findOne('seller-id', 'another-store-article'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(findArticle).toHaveBeenCalledWith({
        where: {
          id: 'another-store-article',
          storeId: 'seller-store',
        },
        include: { product: { select: { name: true } } },
      });
    });
  });

  describe('update', () => {
    it('should update article scope and content within the authenticated store', async () => {
      const article = {
        id: 'article-id',
        storeId: 'seller-store',
        title: 'Updated returns',
        topic: '',
        content: 'Updated details',
        productId: null,
        product: null,
      };
      updateMany.mockResolvedValue({ count: 1 });
      findArticle.mockResolvedValue(article);

      await expect(
        service.update('seller-id', 'article-id', {
          title: ' Updated returns ',
          topic: ' ',
          content: ' Updated details ',
          productId: null,
        }),
      ).resolves.toEqual(article);

      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'article-id', storeId: 'seller-store' },
        data: {
          title: 'Updated returns',
          topic: '',
          content: 'Updated details',
          productId: null,
        },
      });
      expect(findArticle).toHaveBeenCalledWith({
        where: { id: 'article-id', storeId: 'seller-store' },
        include: { product: { select: { name: true } } },
      });
    });

    it('should reject empty updates', async () => {
      await expect(
        service.update('seller-id', 'article-id', {}),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(updateMany).not.toHaveBeenCalled();
    });

    it('should reject updates with an empty title or article body', async () => {
      await expect(
        service.update('seller-id', 'article-id', {
          title: '   ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.update('seller-id', 'article-id', {
          content: '   ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(updateMany).not.toHaveBeenCalled();
    });

    it('should reject a product owned by another store', async () => {
      findProduct.mockResolvedValue(null);

      await expect(
        service.update('seller-id', 'article-id', {
          productId: 'another-store-product',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(findProduct).toHaveBeenCalledWith({
        where: {
          id: 'another-store-product',
          storeId: 'seller-store',
        },
        select: { id: true },
      });
      expect(updateMany).not.toHaveBeenCalled();
    });

    it('should not update an article owned by another store', async () => {
      updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update('seller-id', 'another-store-article', {
          title: 'Changed',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: 'another-store-article',
          storeId: 'seller-store',
        },
        data: { title: 'Changed' },
      });
      expect(findArticle).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete an article within the authenticated store', async () => {
      deleteMany.mockResolvedValue({ count: 1 });

      await expect(service.remove('seller-id', 'article-id')).resolves.toBe(
        true,
      );

      expect(deleteMany).toHaveBeenCalledWith({
        where: { id: 'article-id', storeId: 'seller-store' },
      });
    });

    it('should not delete an article owned by another store', async () => {
      deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.remove('seller-id', 'another-store-article'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(deleteMany).toHaveBeenCalledWith({
        where: {
          id: 'another-store-article',
          storeId: 'seller-store',
        },
      });
    });
  });
});
