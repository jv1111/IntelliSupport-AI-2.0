import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createKnowledgeArticleFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { KnowledgeService } from '../src/modules/knowledge/knowledge.service.js';

describe('KnowledgeService', () => {
  const service = new KnowledgeService(prisma);

  describe('create', () => {
    it('should create a trimmed article for the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const result = await service.create(seller.id, {
        title: ' Returns ',
        topic: ' Policies ',
        content: ' Return details ',
        productId: ` ${product.id} `,
      });

      expect(result).toMatchObject({
        storeId: seller.store!.id,
        title: 'Returns',
        topic: 'Policies',
        content: 'Return details',
        productId: product.id,
        product: { name: 'CloudScale' },
      });

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: result.id },
      });

      expect(savedArticle?.storeId).toBe(seller.store!.id);
      expect(savedArticle?.productId).toBe(product.id);
    });

    it('should normalize an empty product ID to null', async () => {
      const seller = await createBusinessFixture();

      const result = await service.create(seller.id, {
        title: 'Returns',
        content: 'Return details',
        productId: '   ',
      });

      expect(result.productId).toBeNull();

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: result.id },
      });

      expect(savedArticle?.productId).toBeNull();
      expect(savedArticle?.topic).toBe('');
    });

    it('should reject a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.create(seller.id, {
          title: 'Returns',
          content: 'Return details',
          productId: product.id,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.knowledgeArticle.count()).toBe(0);
    });

    it('should reject an empty title or article body', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.create(seller.id, {
          title: ' ',
          content: 'Return details',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.create(seller.id, {
          title: 'Returns',
          content: ' ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.knowledgeArticle.count()).toBe(0);
    });

    it('should reject creation when the authenticated business has no store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(
        service.create(seller.id, {
          title: 'Returns',
          content: 'Return details',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.knowledgeArticle.count()).toBe(0);
    });
  });

  describe('findAll', () => {
    it('should list articles only from the authenticated store in descending creation order', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();

      const older = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Older Article',
          topic: 'Policies',
          content: 'Older content',
          createdAt: new Date('2025-01-01T00:00:00.000Z'),
        },
      });

      const newer = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Newer Article',
          topic: 'Policies',
          content: 'Newer content',
          createdAt: new Date('2025-02-01T00:00:00.000Z'),
        },
      });

      await createKnowledgeArticleFixture(anotherSeller.store!.id);

      const result = await service.findAll(seller.id);

      expect(result.map((article) => article.id)).toEqual([newer.id, older.id]);
    });

    it('should reject listing when the authenticated business has no store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(service.findAll(seller.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should find an article within the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const article = await createKnowledgeArticleFixture(
        seller.store!.id,
        product.id,
        {
          title: 'Returns',
          content: 'Return details',
        },
      );

      const result = await service.findOne(seller.id, article.id);

      expect(result).toMatchObject({
        id: article.id,
        storeId: seller.store!.id,
        title: 'Returns',
        content: 'Return details',
        product: { name: 'CloudScale' },
      });
    });

    it('should not return an article owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(
        anotherSeller.store!.id,
      );

      await expect(
        service.findOne(seller.id, article.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update article scope and content within the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const article = await createKnowledgeArticleFixture(
        seller.store!.id,
        product.id,
      );

      const result = await service.update(seller.id, article.id, {
        title: ' Updated returns ',
        topic: ' ',
        content: ' Updated details ',
        productId: null,
      });

      expect(result).toMatchObject({
        id: article.id,
        storeId: seller.store!.id,
        title: 'Updated returns',
        topic: '',
        content: 'Updated details',
        productId: null,
        product: null,
      });

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
      });

      expect(savedArticle?.title).toBe('Updated returns');
      expect(savedArticle?.topic).toBe('');
      expect(savedArticle?.content).toBe('Updated details');
      expect(savedArticle?.productId).toBeNull();
    });

    it('should reject empty updates', async () => {
      const seller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(seller.store!.id);

      await expect(
        service.update(seller.id, article.id, {}),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject updates with an empty title or article body', async () => {
      const seller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(seller.store!.id);

      await expect(
        service.update(seller.id, article.id, {
          title: '   ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.update(seller.id, article.id, {
          content: '   ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(seller.store!.id);
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.update(seller.id, article.id, {
          productId: product.id,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
      });

      expect(savedArticle?.productId).toBeNull();
    });

    it('should reject updates to sample articles', async () => {
      const seller = await createBusinessFixture();
      const article = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Sample Article',
          topic: 'Policies',
          content: 'Sample content',
          isSample: true,
        },
      });

      await expect(
        service.update(seller.id, article.id, {
          title: 'Changed',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
      });

      expect(savedArticle?.title).toBe('Sample Article');
    });

    it('should not update an article owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(
        anotherSeller.store!.id,
        null,
        { title: 'Original Article' },
      );

      await expect(
        service.update(seller.id, article.id, {
          title: 'Changed',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: article.id },
      });

      expect(savedArticle?.title).toBe('Original Article');
    });
  });

  describe('remove', () => {
    it('should delete an article within the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(seller.store!.id);

      await expect(service.remove(seller.id, article.id)).resolves.toBe(true);

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: article.id },
        }),
      ).toBeNull();
    });

    it('should reject deletion of sample articles', async () => {
      const seller = await createBusinessFixture();
      const article = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Sample Article',
          topic: 'Policies',
          content: 'Sample content',
          isSample: true,
        },
      });

      await expect(
        service.remove(seller.id, article.id),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: article.id },
        }),
      ).not.toBeNull();
    });

    it('should not delete an article owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const article = await createKnowledgeArticleFixture(
        anotherSeller.store!.id,
      );

      await expect(
        service.remove(seller.id, article.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: article.id },
        }),
      ).not.toBeNull();
    });
  });

  describe('findForProduct', () => {
    it('should return product-specific and general articles from the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();

      const product = await createProductFixture(seller.store!.id);
      const anotherProduct = await createProductFixture(seller.store!.id);

      const productArticle = await createKnowledgeArticleFixture(
        seller.store!.id,
        product.id,
      );
      const generalArticle = await createKnowledgeArticleFixture(
        seller.store!.id,
      );
      await createKnowledgeArticleFixture(seller.store!.id, anotherProduct.id);
      await createKnowledgeArticleFixture(anotherSeller.store!.id);

      const result = await service.findForProduct(seller.id, product.id);
      const resultIds = result.map((article) => article.id);

      expect(resultIds).toContain(productArticle.id);
      expect(resultIds).toContain(generalArticle.id);
      expect(resultIds).toHaveLength(2);
    });

    it('should reject a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.findForProduct(seller.id, product.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
