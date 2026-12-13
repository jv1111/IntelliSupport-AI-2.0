import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  bucket: vi.fn(),
  file: vi.fn(),
  save: vi.fn(),
  getSignedUrl: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@google-cloud/storage', () => ({
  Storage: class {
    bucket = mocks.bucket;
  },
}));

import { ProductImageStorageService } from '../src/modules/products/product-image-storage.service.js';

describe('ProductImageStorageService', () => {
  const service = new ProductImageStorageService();

  beforeEach(() => {
    vi.clearAllMocks();

    process.env.GCS_BUCKET_NAME = 'intellisupport-test-bucket';

    mocks.bucket.mockReturnValue({ file: mocks.file });
    mocks.file.mockReturnValue({
      save: mocks.save,
      getSignedUrl: mocks.getSignedUrl,
      delete: mocks.delete,
    });

    mocks.save.mockResolvedValue(undefined);
    mocks.getSignedUrl.mockResolvedValue(['https://storage.example/image.png']);
    mocks.delete.mockResolvedValue(undefined);
  });

  it('should upload product images under Intelli/Product', async () => {
    const buffer = Buffer.from('image');

    const result = await service.upload('product-id', buffer, 'image/png');

    expect(result).toMatch(/^Intelli\/Product\/product-id\/[a-f0-9-]+\.png$/);
    expect(mocks.bucket).toHaveBeenCalledWith('intellisupport-test-bucket');
    expect(mocks.file).toHaveBeenCalledWith(result);
    expect(mocks.save).toHaveBeenCalledWith(
      buffer,
      expect.objectContaining({
        resumable: false,
        metadata: expect.objectContaining({
          contentType: 'image/png',
        }),
      }),
    );
  });

  it('should reject unsupported image formats', async () => {
    await expect(
      service.upload('product-id', Buffer.from('image'), 'image/gif'),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('should generate signed read URLs', async () => {
    const result = await service.getSignedUrl(
      'Intelli/Product/product-id/image.png',
    );

    expect(result).toBe('https://storage.example/image.png');
    expect(mocks.getSignedUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        version: 'v4',
        action: 'read',
      }),
    );
  });

  it('should delete stored product images', async () => {
    await service.delete('Intelli/Product/product-id/image.png');

    expect(mocks.delete).toHaveBeenCalledWith({
      ignoreNotFound: true,
    });
  });

  it('should reject object paths outside the product image folder', async () => {
    await expect(
      service.delete('other-folder/image.png'),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(mocks.file).not.toHaveBeenCalled();
  });

  it('should reject storage operations without a configured bucket', async () => {
    delete process.env.GCS_BUCKET_NAME;

    await expect(
      service.getSignedUrl('Intelli/Product/product-id/image.png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
