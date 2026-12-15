import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import type { ProductImageStorageService } from '../src/modules/products/product-image-storage.service.js';
import { ProductsResolver } from '../src/modules/products/products.resolver.js';
import { ProductsService } from '../src/modules/products/products.service.js';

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

describe('ProductsResolver', () => {
  const productsService = new ProductsService(prisma);
  const sessionsService = new SessionsService(prisma);
  const getSignedUrl = vi.fn();
  const deleteImage = vi.fn();

  const resolver = new ProductsResolver(productsService, sessionsService, {
    getSignedUrl,
    delete: deleteImage,
  } as unknown as ProductImageStorageService);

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

  beforeEach(() => {
    getSignedUrl.mockReset();
    deleteImage.mockReset();
    getSignedUrl.mockResolvedValue('https://storage.example/image.png');
    deleteImage.mockResolvedValue(undefined);
  });

  describe('authentication', () => {
    it('should reject requests without a session cookie', async () => {
      await expect(resolver.products(createContext())).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      await expect(
        resolver.createProduct(
          { name: 'CloudScale', description: 'Managed hosting' },
          createContext(),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should reject requests with an invalid session', async () => {
      await expect(
        resolver.products(
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('products', () => {
    it('should list only products belonging to the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const anotherSeller = await createBusinessFixture();

      const product = await createProductFixture(seller.store!.id);
      await createProductFixture(anotherSeller.store!.id);

      const result = await resolver.products(context);

      expect(result.map((item) => item.id)).toEqual([product.id]);
    });
  });

  describe('product', () => {
    it('should return a product belonging to the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      const result = await resolver.product(product.id, context);

      expect(result).toMatchObject({
        id: product.id,
        storeId: seller.store!.id,
        name: product.name,
      });
    });

    it('should not return a product owned by another seller', async () => {
      const { context } = await createAuthenticatedContext();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        resolver.product(product.id, context),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('createProduct', () => {
    it('should create a product for the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();

      const result = await resolver.createProduct(
        {
          name: ' CloudScale ',
          description: ' Managed hosting ',
          sku: ' CS-01 ',
          price: 49.99,
        },
        context,
      );

      expect(result).toMatchObject({
        storeId: seller.store!.id,
        name: 'CloudScale',
        description: 'Managed hosting',
        sku: 'CS-01',
        price: 49.99,
      });

      expect(
        await prisma.product.findUnique({
          where: { id: result.id },
        }),
      ).not.toBeNull();
    });
  });

  describe('updateProduct', () => {
    it('should update a product for the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      const result = await resolver.updateProduct(
        product.id,
        {
          name: 'Updated CloudScale',
          price: 125.5,
        },
        context,
      );

      expect(result).toMatchObject({
        id: product.id,
        name: 'Updated CloudScale',
        price: 125.5,
      });

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.name).toBe('Updated CloudScale');
      expect(savedProduct?.price?.toString()).toBe('125.5');
    });
  });

  describe('imageUrl', () => {
    it('should return a signed URL for a product image', async () => {
      const { seller } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);
      const imagePath = `Intelli/Product/${product.id}/image.png`;

      await prisma.product.update({
        where: { id: product.id },
        data: { imagePath },
      });

      const savedProduct = await productsService.findOne(seller.id, product.id);

      await expect(resolver.imageUrl(savedProduct)).resolves.toBe(
        'https://storage.example/image.png',
      );

      expect(getSignedUrl).toHaveBeenCalledWith(imagePath);
    });

    it('should return null when a product has no image', async () => {
      const { seller } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);
      const savedProduct = await productsService.findOne(seller.id, product.id);

      await expect(resolver.imageUrl(savedProduct)).resolves.toBeNull();

      expect(getSignedUrl).not.toHaveBeenCalled();
    });
  });

  describe('deleteProduct', () => {
    it('should delete a product for the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      await expect(resolver.deleteProduct(product.id, context)).resolves.toBe(
        true,
      );

      expect(
        await prisma.product.findUnique({
          where: { id: product.id },
        }),
      ).toBeNull();

      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('should delete the stored image when deleting a product', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);
      const imagePath = `Intelli/Product/${product.id}/image.png`;

      await prisma.product.update({
        where: { id: product.id },
        data: { imagePath },
      });

      await expect(resolver.deleteProduct(product.id, context)).resolves.toBe(
        true,
      );

      expect(deleteImage).toHaveBeenCalledWith(imagePath);

      expect(
        await prisma.product.findUnique({
          where: { id: product.id },
        }),
      ).toBeNull();
    });
  });
});
