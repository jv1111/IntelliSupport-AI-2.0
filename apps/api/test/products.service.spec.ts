import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { ProductsService } from '../src/modules/products/products.service.js';

describe('ProductsService', () => {
  const service = new ProductsService(prisma);

  describe('create', () => {
    it('should create a product for the authenticated seller store', async () => {
      const seller = await createBusinessFixture();

      const result = await service.create(seller.id, {
        name: ' CloudScale ',
        sku: ' CS-01 ',
        description: ' Managed hosting ',
        organization: ' Stratos Systems ',
      });

      expect(result).toMatchObject({
        storeId: seller.store!.id,
        name: 'CloudScale',
        sku: 'CS-01',
        description: 'Managed hosting',
        price: null,
        organization: 'Stratos Systems',
      });

      const savedProduct = await prisma.product.findUnique({
        where: { id: result.id },
      });

      expect(savedProduct).not.toBeNull();
      expect(savedProduct?.storeId).toBe(seller.store!.id);
      expect(savedProduct?.name).toBe('CloudScale');
    });

    it('should create a product with an optional price', async () => {
      const seller = await createBusinessFixture();

      const result = await service.create(seller.id, {
        name: 'CloudScale',
        description: 'Managed hosting',
        price: 49.99,
      });

      expect(result.price).toBe(49.99);

      const savedProduct = await prisma.product.findUnique({
        where: { id: result.id },
      });

      expect(savedProduct?.price?.toString()).toBe('49.99');
    });

    it('should reject a negative product price', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.create(seller.id, {
          name: 'CloudScale',
          description: 'Managed hosting',
          price: -1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.product.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);
    });

    it('should reject products without a name', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.create(seller.id, {
          name: '  ',
          description: 'Managed hosting',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.product.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);
    });

    it('should reject products without a description', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.create(seller.id, {
          name: 'CloudScale',
          description: '  ',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.product.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);
    });

    it('should reject product creation when the seller has no store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(
        service.create(seller.id, {
          name: 'CloudScale',
          description: 'Managed hosting',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.product.count()).toBe(0);
    });
  });

  describe('findAll', () => {
    it('should list only products for the authenticated seller store in descending creation order', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();

      const older = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'Older Product',
          description: 'Older product description',
          createdAt: new Date('2025-01-01T00:00:00.000Z'),
        },
      });

      const newer = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'Newer Product',
          description: 'Newer product description',
          createdAt: new Date('2025-02-01T00:00:00.000Z'),
        },
      });

      await createProductFixture(anotherSeller.store!.id);

      const result = await service.findAll(seller.id);

      expect(result.map((product) => product.id)).toEqual([newer.id, older.id]);
    });
  });

  describe('findOne', () => {
    it('should find a product only within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
        description: 'Managed hosting',
      });

      const result = await service.findOne(seller.id, product.id);

      expect(result).toMatchObject({
        id: product.id,
        storeId: seller.store!.id,
        name: 'CloudScale',
        description: 'Managed hosting',
        price: null,
      });
    });

    it('should not return a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.findOne(seller.id, product.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a product within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
        sku: 'CS-01',
        description: 'Managed hosting',
        organization: 'Stratos Systems',
      });

      const result = await service.update(seller.id, product.id, {
        name: ' Updated CloudScale ',
        sku: ' ',
        price: 125.5,
        organization: '',
      });

      expect(result).toMatchObject({
        id: product.id,
        name: 'Updated CloudScale',
        sku: null,
        price: 125.5,
        organization: null,
      });

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.name).toBe('Updated CloudScale');
      expect(savedProduct?.sku).toBeNull();
      expect(savedProduct?.price?.toString()).toBe('125.5');
      expect(savedProduct?.organization).toBeNull();
    });

    it('should reject an empty update', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.update(seller.id, product.id, {}),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should not update a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id, {
        name: 'Original Product',
      });

      await expect(
        service.update(seller.id, product.id, {
          name: 'Changed name',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.name).toBe('Original Product');
    });
  });

  describe('updateImagePath', () => {
    it('should update the image path within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const imagePath = `Intelli/Product/${product.id}/image.png`;

      const result = await service.updateImagePath(
        seller.id,
        product.id,
        imagePath,
      );

      expect(result.imagePath).toBe(imagePath);

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBe(imagePath);
    });

    it('should clear the image path within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'Product with image',
      });

      await prisma.product.update({
        where: { id: product.id },
        data: { imagePath: 'Intelli/Product/image.png' },
      });

      const result = await service.updateImagePath(seller.id, product.id, null);

      expect(result.imagePath).toBeNull();

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBeNull();
    });

    it('should not update an image belonging to another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.updateImagePath(
          seller.id,
          product.id,
          `Intelli/Product/${product.id}/image.png`,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBeNull();
    });
  });

  describe('remove', () => {
    it('should delete a product within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(service.remove(seller.id, product.id)).resolves.toBe(true);

      expect(
        await prisma.product.findUnique({
          where: { id: product.id },
        }),
      ).toBeNull();
    });

    it('should not delete a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.remove(seller.id, product.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.product.findUnique({
          where: { id: product.id },
        }),
      ).not.toBeNull();
    });
  });
});
