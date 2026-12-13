import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { ProductsResolver } from '../src/modules/products/products.resolver.js';
import type { ProductsService } from '../src/modules/products/products.service.js';
import type { ProductImageStorageService } from '../src/modules/products/product-image-storage.service.js';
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

describe('ProductsResolver', () => {
  const validate = vi.fn<SessionsService['validate']>();
  const findAll = vi.fn<ProductsService['findAll']>();
  const findOne = vi.fn<ProductsService['findOne']>();
  const create = vi.fn<ProductsService['create']>();
  const update = vi.fn<ProductsService['update']>();
  const remove = vi.fn<ProductsService['remove']>();
  const getSignedUrl = vi.fn<ProductImageStorageService['getSignedUrl']>();
  const deleteImage = vi.fn<ProductImageStorageService['delete']>();

  const resolver = new ProductsResolver(
    { findAll, findOne, create, update, remove } as unknown as ProductsService,
    { validate } as unknown as SessionsService,
    {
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

  const authenticatedContext = () =>
    createContext(`${SESSION_COOKIE_NAME}=session-token`);

  const expectNoProductServiceCalls = () => {
    expect(findAll).not.toHaveBeenCalled();
    expect(findOne).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  };

  const protectedOperations: {
    name: string;
    execute: (context: TestContext) => Promise<unknown>;
  }[] = [
    {
      name: 'products',
      execute: (context) => resolver.products(context),
    },
    {
      name: 'product',
      execute: (context) => resolver.product('product-id', context),
    },
    {
      name: 'createProduct',
      execute: (context) =>
        resolver.createProduct(
          { name: 'CloudScale', description: 'Managed hosting' },
          context,
        ),
    },
    {
      name: 'updateProduct',
      execute: (context) =>
        resolver.updateProduct(
          'product-id',
          { name: 'Updated CloudScale' },
          context,
        ),
    },
    {
      name: 'deleteProduct',
      execute: (context) => resolver.deleteProduct('product-id', context),
    },
  ];

  beforeEach(() => {
    validate.mockReset();
    findAll.mockReset();
    findOne.mockReset();
    create.mockReset();
    update.mockReset();
    remove.mockReset();
    getSignedUrl.mockReset();
    deleteImage.mockReset();
    deleteImage.mockResolvedValue(undefined);
  });

  describe('authentication', () => {
    it.each(protectedOperations)(
      'should reject $name requests without a session cookie',
      async ({ execute }) => {
        await expect(execute(createContext())).rejects.toBeInstanceOf(
          UnauthorizedException,
        );

        expect(validate).not.toHaveBeenCalled();
        expectNoProductServiceCalls();
      },
    );

    it.each(protectedOperations)(
      'should reject $name requests with an invalid session',
      async ({ execute }) => {
        validate.mockResolvedValue(null);

        await expect(
          execute(createContext(`${SESSION_COOKIE_NAME}=invalid-token`)),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        expect(validate).toHaveBeenCalledWith('invalid-token');
        expectNoProductServiceCalls();
      },
    );
  });

  describe('products', () => {
    it('should return products for the authenticated seller', async () => {
      const products = [product];

      validate.mockResolvedValue(user);
      findAll.mockResolvedValue(products);

      const result = await resolver.products(authenticatedContext());

      expect(result).toEqual(products);
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findAll).toHaveBeenCalledWith(user.id);
    });
  });

  describe('product', () => {
    it('should return a product for the authenticated seller', async () => {
      validate.mockResolvedValue(user);
      findOne.mockResolvedValue(product);

      const result = await resolver.product(
        'product-id',
        authenticatedContext(),
      );

      expect(result).toEqual(product);
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findOne).toHaveBeenCalledWith(user.id, 'product-id');
    });
  });

  describe('createProduct', () => {
    it('should create a product for the authenticated seller', async () => {
      const input = {
        name: 'CloudScale',
        description: 'Managed hosting',
      };

      validate.mockResolvedValue(user);
      create.mockResolvedValue(product);

      const result = await resolver.createProduct(
        input,
        authenticatedContext(),
      );

      expect(result).toEqual(product);
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(create).toHaveBeenCalledWith(user.id, input);
    });
  });

  describe('updateProduct', () => {
    it('should update a product for the authenticated seller', async () => {
      const input = {
        name: 'Updated CloudScale',
      };
      const updatedProduct = {
        ...product,
        name: 'Updated CloudScale',
      };

      validate.mockResolvedValue(user);
      update.mockResolvedValue(updatedProduct);

      const result = await resolver.updateProduct(
        'product-id',
        input,
        authenticatedContext(),
      );

      expect(result).toEqual(updatedProduct);
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(update).toHaveBeenCalledWith(user.id, 'product-id', input);
    });
  });

  describe('imageUrl', () => {
    it('should return a signed URL for a product image', async () => {
      const productWithImage = {
        ...product,
        imagePath: 'Intelli/Product/product-id/image.png',
      };
      getSignedUrl.mockResolvedValue('https://storage.example/image.png');

      await expect(resolver.imageUrl(productWithImage)).resolves.toBe(
        'https://storage.example/image.png',
      );

      expect(getSignedUrl).toHaveBeenCalledWith(productWithImage.imagePath);
    });

    it('should return null when a product has no image', async () => {
      await expect(resolver.imageUrl(product)).resolves.toBeNull();
      expect(getSignedUrl).not.toHaveBeenCalled();
    });
  });

  describe('deleteProduct', () => {
    it('should delete a product for the authenticated seller', async () => {
      validate.mockResolvedValue(user);
      findOne.mockResolvedValue(product);
      remove.mockResolvedValue(true);

      const result = await resolver.deleteProduct(
        'product-id',
        authenticatedContext(),
      );

      expect(result).toBe(true);
      expect(validate).toHaveBeenCalledWith('session-token');
      expect(findOne).toHaveBeenCalledWith(user.id, 'product-id');
      expect(remove).toHaveBeenCalledWith(user.id, 'product-id');
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('should remove the stored image when deleting a product', async () => {
      validate.mockResolvedValue(user);
      findOne.mockResolvedValue({
        ...product,
        imagePath: 'Intelli/Product/product-id/image.png',
      });
      remove.mockResolvedValue(true);

      await expect(
        resolver.deleteProduct('product-id', authenticatedContext()),
      ).resolves.toBe(true);

      expect(deleteImage).toHaveBeenCalledWith(
        'Intelli/Product/product-id/image.png',
      );
    });
  });
});
