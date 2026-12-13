import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';
import type { SessionsService } from '../src/modules/sessions/sessions.service.js';
import type { ProductImageStorageService } from '../src/modules/products/product-image-storage.service.js';
import { ProductsController } from '../src/modules/products/products.controller.js';
import type { ProductsService } from '../src/modules/products/products.service.js';

function createContext(cookieHeader?: string): Request {
  return {
    headers: { cookie: cookieHeader },
  } as Request;
}

describe('ProductsController', () => {
  const validate = vi.fn<SessionsService['validate']>();
  const findOne = vi.fn<ProductsService['findOne']>();
  const updateImagePath = vi.fn<ProductsService['updateImagePath']>();
  const upload = vi.fn<ProductImageStorageService['upload']>();
  const getSignedUrl = vi.fn<ProductImageStorageService['getSignedUrl']>();
  const deleteImage = vi.fn<ProductImageStorageService['delete']>();

  const controller = new ProductsController(
    { findOne, updateImagePath } as unknown as ProductsService,
    { validate } as unknown as SessionsService,
    {
      upload,
      getSignedUrl,
      delete: deleteImage,
    } as unknown as ProductImageStorageService,
  );

  const user = {
    id: 'seller-id',
    username: 'seller',
  };

  const product = {
    id: 'product-id',
    name: 'CloudScale',
    sku: 'CS-01',
    description: 'Managed hosting',
    organization: 'Stratos Systems',
    imagePath: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const file = {
    buffer: Buffer.from('image'),
    mimetype: 'image/png',
  };

  const authenticatedContext = () =>
    createContext(`${SESSION_COOKIE_NAME}=session-token`);

  beforeEach(() => {
    validate.mockReset();
    findOne.mockReset();
    updateImagePath.mockReset();
    upload.mockReset();
    getSignedUrl.mockReset();
    deleteImage.mockReset();

    validate.mockResolvedValue(user);
    findOne.mockResolvedValue(product);
    updateImagePath.mockResolvedValue(product);
    upload.mockResolvedValue('Intelli/Product/product-id/new-image.png');
    getSignedUrl.mockResolvedValue('https://storage.example/new-image.png');
    deleteImage.mockResolvedValue(undefined);
  });

  describe('authentication', () => {
    const protectedOperations = [
      {
        name: 'uploadImage',
        execute: () =>
          controller.uploadImage(
            'product-id',
            createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
            file,
          ),
      },
      {
        name: 'removeImage',
        execute: () =>
          controller.removeImage(
            'product-id',
            createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
          ),
      },
    ];

    it.each(protectedOperations)(
      'should reject $name requests with an invalid session',
      async ({ execute }) => {
        validate.mockResolvedValue(null);

        await expect(execute()).rejects.toBeInstanceOf(UnauthorizedException);

        expect(validate).toHaveBeenCalledWith('invalid-token');
        expect(findOne).not.toHaveBeenCalled();
        expect(updateImagePath).not.toHaveBeenCalled();
        expect(upload).not.toHaveBeenCalled();
        expect(getSignedUrl).not.toHaveBeenCalled();
        expect(deleteImage).not.toHaveBeenCalled();
      },
    );
  });

  describe('uploadImage', () => {
    it('should require an authenticated business session', async () => {
      await expect(
        controller.uploadImage('product-id', createContext(), file),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(validate).not.toHaveBeenCalled();
      expect(findOne).not.toHaveBeenCalled();
      expect(upload).not.toHaveBeenCalled();
    });

    it('should upload an image for a product owned by the seller', async () => {
      const result = await controller.uploadImage(
        'product-id',
        authenticatedContext(),
        file,
      );

      expect(result).toEqual({
        imageUrl: 'https://storage.example/new-image.png',
      });
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findOne).toHaveBeenCalledWith('seller-id', 'product-id');
      expect(upload).toHaveBeenCalledWith(
        'product-id',
        file.buffer,
        'image/png',
      );
      expect(updateImagePath).toHaveBeenCalledWith(
        'seller-id',
        'product-id',
        'Intelli/Product/product-id/new-image.png',
      );
    });

    it('should remove the previous image after replacing it', async () => {
      findOne.mockResolvedValue({
        ...product,
        imagePath: 'Intelli/Product/product-id/old-image.png',
      });

      await controller.uploadImage('product-id', authenticatedContext(), file);

      expect(deleteImage).toHaveBeenCalledWith(
        'Intelli/Product/product-id/old-image.png',
      );
    });

    it('should remove an uploaded object if database persistence fails', async () => {
      updateImagePath.mockRejectedValue(new Error('Database update failed'));

      await expect(
        controller.uploadImage('product-id', authenticatedContext(), file),
      ).rejects.toThrow('Database update failed');

      expect(deleteImage).toHaveBeenCalledWith(
        'Intelli/Product/product-id/new-image.png',
      );
    });
  });

  describe('removeImage', () => {
    it('should require an authenticated business session', async () => {
      await expect(
        controller.removeImage('product-id', createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(findOne).not.toHaveBeenCalled();
      expect(updateImagePath).not.toHaveBeenCalled();
    });

    it('should clear the image path and delete the stored image', async () => {
      findOne.mockResolvedValue({
        ...product,
        imagePath: 'Intelli/Product/product-id/image.png',
      });

      await expect(
        controller.removeImage('product-id', authenticatedContext()),
      ).resolves.toEqual({ success: true });

      expect(updateImagePath).toHaveBeenCalledWith(
        'seller-id',
        'product-id',
        null,
      );
      expect(deleteImage).toHaveBeenCalledWith(
        'Intelli/Product/product-id/image.png',
      );
    });

    it('should succeed when the product has no image', async () => {
      await expect(
        controller.removeImage('product-id', authenticatedContext()),
      ).resolves.toEqual({ success: true });

      expect(updateImagePath).not.toHaveBeenCalled();
      expect(deleteImage).not.toHaveBeenCalled();
    });
  });
});
