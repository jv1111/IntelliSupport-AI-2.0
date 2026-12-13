import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Storage } from '@google-cloud/storage';
import { randomUUID } from 'node:crypto';

const PRODUCT_IMAGE_PREFIX = 'Intelli/Product/';
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const SIGNED_URL_LIFETIME_MS = 15 * 60 * 1000;

@Injectable()
export class ProductImageStorageService {
  private readonly storage = new Storage();

  async upload(
    productId: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    const extension = IMAGE_EXTENSIONS[contentType];

    if (!extension) {
      throw new BadRequestException('Unsupported product image format');
    }

    const objectPath = `${PRODUCT_IMAGE_PREFIX}${productId}/${randomUUID()}.${extension}`;

    await this.getBucket()
      .file(objectPath)
      .save(buffer, {
        resumable: false,
        metadata: {
          contentType,
          cacheControl: 'private, max-age=900',
        },
      });

    return objectPath;
  }

  async getSignedUrl(objectPath: string): Promise<string> {
    const [url] = await this.getObject(objectPath).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + SIGNED_URL_LIFETIME_MS,
    });

    return url;
  }

  async delete(objectPath: string): Promise<void> {
    await this.getObject(objectPath).delete({
      ignoreNotFound: true,
    });
  }

  private getBucket() {
    const bucketName = process.env.GCS_BUCKET_NAME?.trim();

    if (!bucketName) {
      throw new ServiceUnavailableException(
        'Product image storage is not configured',
      );
    }

    return this.storage.bucket(bucketName);
  }

  private getObject(objectPath: string) {
    if (!objectPath.startsWith(PRODUCT_IMAGE_PREFIX)) {
      throw new BadRequestException('Invalid product image path');
    }

    return this.getBucket().file(objectPath);
  }
}
