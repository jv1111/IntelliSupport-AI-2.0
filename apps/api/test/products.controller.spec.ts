import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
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
import { ProductsController } from '../src/modules/products/products.controller.js';
import { ProductsService } from '../src/modules/products/products.service.js';

function createContext(cookieHeader?: string): Request {
  return {
    headers: { cookie: cookieHeader },
  } as Request;
}

describe('ProductsController', () => {
  const productsService = new ProductsService(prisma);
  const sessionsService = new SessionsService(prisma);

  const upload = vi.fn();
  const getSignedUrl = vi.fn();
  const deleteImage = vi.fn();

  const controller = new ProductsController(productsService, sessionsService, {
    upload,
    getSignedUrl,
    delete: deleteImage,
  } as unknown as ProductImageStorageService);

  const file = {
    buffer: Buffer.from('image'),
    mimetype: 'image/png',
  };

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
    upload.mockReset();
    getSignedUrl.mockReset();
    deleteImage.mockReset();

    upload.mockResolvedValue('Intelli/Product/product-id/new-image.png');
    getSignedUrl.mockResolvedValue('https://storage.example/image.png');
    deleteImage.mockResolvedValue(undefined);
  });

  describe('authentication', () => {
    it('should reject requests without a session cookie', async () => {
      await expect(
        controller.uploadImage('product-id', createContext(), file),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(upload).not.toHaveBeenCalled();
    });

    it('should reject requests with an invalid session', async () => {
      await expect(
        controller.removeImage(
          'product-id',
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(deleteImage).not.toHaveBeenCalled();
    });
  });

  describe('uploadImage', () => {
    it('should upload an image and persist its path for the authenticated seller', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);
      const oldImagePath = `Intelli/Product/${product.id}/old-image.png`;
      const newImagePath = `Intelli/Product/${product.id}/new-image.png`;

      await prisma.product.update({
        where: { id: product.id },
        data: { imagePath: oldImagePath },
      });

      upload.mockResolvedValue(newImagePath);

      const result = await controller.uploadImage(product.id, context, file);

      expect(result).toEqual({
        imageUrl: 'https://storage.example/image.png',
      });

      expect(upload).toHaveBeenCalledWith(product.id, file.buffer, 'image/png');
      expect(getSignedUrl).toHaveBeenCalledWith(newImagePath);
      expect(deleteImage).toHaveBeenCalledWith(oldImagePath);

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBe(newImagePath);
    });

    it('should reject products owned by another seller', async () => {
      const { context } = await createAuthenticatedContext();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        controller.uploadImage(product.id, context, file),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(upload).not.toHaveBeenCalled();
    });

    it('should reject modifications to sample products', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      await prisma.product.update({
        where: { id: product.id },
        data: { isSample: true },
      });

      await expect(
        controller.uploadImage(product.id, context, file),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(upload).not.toHaveBeenCalled();
    });
  });

  describe('removeImage', () => {
    it('should clear the persisted image path and delete the stored image', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);
      const imagePath = `Intelli/Product/${product.id}/image.png`;

      await prisma.product.update({
        where: { id: product.id },
        data: { imagePath },
      });

      await expect(
        controller.removeImage(product.id, context),
      ).resolves.toEqual({ success: true });

      expect(deleteImage).toHaveBeenCalledWith(imagePath);

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBeNull();
    });

    it('should succeed when the product has no image', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        controller.removeImage(product.id, context),
      ).resolves.toEqual({ success: true });

      expect(deleteImage).not.toHaveBeenCalled();

      const savedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });

      expect(savedProduct?.imagePath).toBeNull();
    });

    it('should reject modifications to sample products', async () => {
      const { seller, context } = await createAuthenticatedContext();
      const product = await createProductFixture(seller.store!.id);

      await prisma.product.update({
        where: { id: product.id },
        data: {
          isSample: true,
          imagePath: 'Intelli/Product/sample/image.png',
        },
      });

      await expect(
        controller.removeImage(product.id, context),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(deleteImage).not.toHaveBeenCalled();
    });
  });
});
