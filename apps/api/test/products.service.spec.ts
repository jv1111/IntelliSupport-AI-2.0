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
        price: null,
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
          price: null,
          organization: 'Stratos Systems',
        },
      });
    });

    it('should create a product with an optional price', async () => {
      create.mockResolvedValue({
        id: 'product-id',
        storeId: 'seller-store',
        name: 'CloudScale',
        sku: null,
        description: 'Managed hosting',
        price: { toNumber: () => 49.99 },
        organization: null,
      });

      const result = await service.create('seller-id', {
        name: 'CloudScale',
        description: 'Managed hosting',
        price: 49.99,
      });

      const input = create.mock.calls[0][0] as {
        data: { price: { toString: () => string } };
      };

      expect(input.data.price.toString()).toBe('49.99');
      expect(result.price).toBe(49.99);
    });

    it('should reject a negative product price', async () => {
      await expect(
        service.create('seller-id', {
          name: 'CloudScale',
          description: 'Managed hosting',
          price: -1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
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
        price: null,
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
        price: { toNumber: () => 125.5 },
        organization: null,
      };
      updateMany.mockResolvedValue({ count: 1 });
      findFirst
        .mockResolvedValueOnce({ isSample: false })
        .mockResolvedValueOnce(product);

      await expect(
        service.update('seller-id', 'product-id', {
          name: ' Updated CloudScale ',
          sku: ' ',
          price: 125.5,
          organization: '',
        }),
      ).resolves.toEqual({ ...product, price: 125.5 });

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: 'product-id',
          storeId: 'seller-store',
          isSample: false,
        },
        data: {
          name: 'Updated CloudScale',
          sku: null,
          price: expect.anything(),
          organization: null,
        },
      });

      expect(updateMany.mock.calls[0][0].data.price.toString()).toBe('125.5');
      expect(findFirst).toHaveBeenNthCalledWith(1, {
        where: { id: 'product-id', storeId: 'seller-store' },
        select: { isSample: true },
      });
      expect(findFirst).toHaveBeenNthCalledWith(2, {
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
      findFirst.mockResolvedValue(null);

      await expect(
        service.update('seller-id', 'another-seller-product', {
          name: 'Changed name',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(updateMany).not.toHaveBeenCalled();
      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-product',
          storeId: 'seller-store',
        },
        select: { isSample: true },
      });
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
        price: null,
      };

      updateMany.mockResolvedValue({ count: 1 });
      findFirst
        .mockResolvedValueOnce({ isSample: false })
        .mockResolvedValueOnce(product);

      await expect(
        service.updateImagePath('seller-id', 'product-id', imagePath),
      ).resolves.toEqual(product);

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: 'product-id',
          storeId: 'seller-store',
          isSample: false,
        },
        data: { imagePath },
      });
    });

    it('should clear the image path within the authenticated seller store', async () => {
      updateMany.mockResolvedValue({ count: 1 });
      findFirst
        .mockResolvedValueOnce({ isSample: false })
        .mockResolvedValueOnce({
          id: 'product-id',
          storeId: 'seller-store',
          imagePath: null,
          price: null,
        });

      await service.updateImagePath('seller-id', 'product-id', null);

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: 'product-id',
          storeId: 'seller-store',
          isSample: false,
        },
        data: { imagePath: null },
      });
    });

    it('should not update an image belonging to another store', async () => {
      findFirst.mockResolvedValue(null);

      await expect(
        service.updateImagePath(
          'seller-id',
          'another-seller-product',
          'Intelli/Product/another-seller-product/image.png',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(updateMany).not.toHaveBeenCalled();
      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-product',
          storeId: 'seller-store',
        },
        select: { isSample: true },
      });
    });
  });

  describe('remove', () => {
    it('should delete a product within the authenticated seller store', async () => {
      findFirst.mockResolvedValue({ isSample: false });
      deleteMany.mockResolvedValue({ count: 1 });

      await expect(service.remove('seller-id', 'product-id')).resolves.toBe(
        true,
      );

      expect(deleteMany).toHaveBeenCalledWith({
        where: {
          id: 'product-id',
          storeId: 'seller-store',
          isSample: false,
        },
      });
    });

    it('should not delete a product owned by another store', async () => {
      findFirst.mockResolvedValue(null);
      deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.remove('seller-id', 'another-seller-product'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(deleteMany).not.toHaveBeenCalled();
      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-product',
          storeId: 'seller-store',
        },
        select: { isSample: true },
      });
    });
  });
});
