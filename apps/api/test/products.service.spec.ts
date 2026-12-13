import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ProductsService } from '../src/modules/products/products.service.js';

describe('ProductsService', () => {
  const findStore = vi.fn();
  const findMany = vi.fn();
  const findFirst = vi.fn();
  const create = vi.fn();
  const updateMany = vi.fn();
  const deleteMany = vi.fn();

  const service = new ProductsService({
    store: { findUnique: findStore },
    product: { findMany, findFirst, create, updateMany, deleteMany },
  } as unknown as PrismaService);

  beforeEach(() => {
    findStore.mockReset();
    findMany.mockReset();
    findFirst.mockReset();
    create.mockReset();
    updateMany.mockReset();
    deleteMany.mockReset();
    findStore.mockResolvedValue({ id: 'seller-store' });
  });

  describe('create', () => {
    it('should create a product for the authenticated seller store', async () => {
      const product = {
        id: 'product-id',
        storeId: 'seller-store',
        name: 'CloudScale',
        sku: 'CS-01',
        description: 'Managed hosting',
        organization: 'Stratos Systems',
      };
      create.mockResolvedValue(product);

      const result = await service.create('seller-id', {
        name: ' CloudScale ',
        sku: ' CS-01 ',
        description: ' Managed hosting ',
        organization: ' Stratos Systems ',
      });

      expect(result).toEqual(product);
      expect(findStore).toHaveBeenCalledWith({
        where: { userBusinessId: 'seller-id' },
        select: { id: true },
      });
      expect(create).toHaveBeenCalledWith({
        data: {
          storeId: 'seller-store',
          name: 'CloudScale',
          sku: 'CS-01',
          description: 'Managed hosting',
          organization: 'Stratos Systems',
        },
      });
    });

    it('should reject products without a name or description', async () => {
      await expect(
        service.create('seller-id', {
          name: '  ',
          description: 'description',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject product creation when the seller has no store', async () => {
      findStore.mockResolvedValue(null);

      await expect(
        service.create('seller-id', {
          name: 'CloudScale',
          description: 'Managed hosting',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list only products for the authenticated seller store', async () => {
      findMany.mockResolvedValue([]);

      await service.findAll('seller-id');

      expect(findMany).toHaveBeenCalledWith({
        where: { storeId: 'seller-store' },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findOne', () => {
    it('should find a product only within the authenticated seller store', async () => {
      const product = {
        id: 'product-id',
        storeId: 'seller-store',
        name: 'CloudScale',
        description: 'Managed hosting',
      };
      findFirst.mockResolvedValue(product);

      await expect(service.findOne('seller-id', 'product-id')).resolves.toEqual(
        product,
      );

      expect(findFirst).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
      });
    });

    it('should not return a product owned by another store', async () => {
      findFirst.mockResolvedValue(null);

      await expect(
        service.findOne('seller-id', 'another-seller-product'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-product',
          storeId: 'seller-store',
        },
      });
    });
  });

  describe('update', () => {
    it('should update a product within the authenticated seller store', async () => {
      const product = {
        id: 'product-id',
        storeId: 'seller-store',
        name: 'Updated CloudScale',
        sku: null,
        description: 'Managed hosting',
        organization: null,
      };
      updateMany.mockResolvedValue({ count: 1 });
      findFirst.mockResolvedValue(product);

      await expect(
        service.update('seller-id', 'product-id', {
          name: ' Updated CloudScale ',
          sku: ' ',
          organization: '',
        }),
      ).resolves.toEqual(product);

      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
        data: {
          name: 'Updated CloudScale',
          sku: null,
          organization: null,
        },
      });
      expect(findFirst).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
      });
    });

    it('should reject an empty update', async () => {
      await expect(
        service.update('seller-id', 'product-id', {}),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(updateMany).not.toHaveBeenCalled();
    });

    it('should not update a product owned by another store', async () => {
      updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update('seller-id', 'another-seller-product', {
          name: 'Changed name',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'another-seller-product', storeId: 'seller-store' },
        data: { name: 'Changed name' },
      });
      expect(findFirst).not.toHaveBeenCalled();
    });
  });

  describe('updateImagePath', () => {
    it('should update the image path within the authenticated seller store', async () => {
      const imagePath = 'Intelli/Product/product-id/image.png';
      const product = {
        id: 'product-id',
        storeId: 'seller-store',
        name: 'CloudScale',
        description: 'Managed hosting',
        imagePath,
      };

      updateMany.mockResolvedValue({ count: 1 });
      findFirst.mockResolvedValue(product);

      await expect(
        service.updateImagePath('seller-id', 'product-id', imagePath),
      ).resolves.toEqual(product);

      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
        data: { imagePath },
      });
    });

    it('should clear the image path within the authenticated seller store', async () => {
      updateMany.mockResolvedValue({ count: 1 });
      findFirst.mockResolvedValue({
        id: 'product-id',
        storeId: 'seller-store',
        imagePath: null,
      });

      await service.updateImagePath('seller-id', 'product-id', null);

      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
        data: { imagePath: null },
      });
    });

    it('should not update an image belonging to another store', async () => {
      updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateImagePath(
          'seller-id',
          'another-seller-product',
          'Intelli/Product/another-seller-product/image.png',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(findFirst).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete a product within the authenticated seller store', async () => {
      deleteMany.mockResolvedValue({ count: 1 });

      await expect(service.remove('seller-id', 'product-id')).resolves.toBe(
        true,
      );

      expect(deleteMany).toHaveBeenCalledWith({
        where: { id: 'product-id', storeId: 'seller-store' },
      });
    });

    it('should not delete a product owned by another store', async () => {
      deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.remove('seller-id', 'another-seller-product'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(deleteMany).toHaveBeenCalledWith({
        where: { id: 'another-seller-product', storeId: 'seller-store' },
      });
    });
  });
});
