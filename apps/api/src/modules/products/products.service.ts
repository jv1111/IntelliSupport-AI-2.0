import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateProductInput } from './dto/create-product.input.js';
import type { UpdateProductInput } from './dto/update-product.input.js';
import type { ProductModel } from './models/product.model.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findBookmarkedByClient(
    userClientId: string,
  ): Promise<ProductModel[]> {
    const bookmarks = await this.prisma.clientProductBookmark.findMany({
      where: { userClientId },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
    });

    return bookmarks.map(({ product }) => this.toProductModel(product));
  }

  async setBookmarkForClient(
    userClientId: string,
    productId: string,
    isBookmarked: boolean,
  ): Promise<boolean> {
    const normalizedProductId = productId.trim();

    if (!normalizedProductId) {
      throw new BadRequestException('Product ID is required');
    }

    if (!isBookmarked) {
      await this.prisma.clientProductBookmark.deleteMany({
        where: {
          userClientId,
          productId: normalizedProductId,
        },
      });

      return false;
    }

    const product = await this.prisma.product.findUnique({
      where: { id: normalizedProductId },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.clientProductBookmark.upsert({
      where: {
        userClientId_productId: {
          userClientId,
          productId: normalizedProductId,
        },
      },
      create: {
        userClientId,
        productId: normalizedProductId,
      },
      update: {},
    });

    return true;
  }

  async findAll(
    userBusinessId: string,
    search?: string,
  ): Promise<ProductModel[]> {
    const storeId = await this.getStoreId(userBusinessId);
    const products = await this.prisma.product.findMany({
      where: {
        storeId,
        ...this.buildSearchFilter(search),
      },
      orderBy: { createdAt: 'desc' },
    });

    return products.map((product) => this.toProductModel(product));
  }

  async findByStoreSlug(
    slug: string,
    search?: string,
  ): Promise<ProductModel[]> {
    const normalizedSlug = slug.trim();

    if (!normalizedSlug) {
      throw new BadRequestException('Store slug is required');
    }

    const products = await this.prisma.product.findMany({
      where: {
        store: {
          is: {
            slug: normalizedSlug,
          },
        },
        ...this.buildSearchFilter(search),
      },
      orderBy: { createdAt: 'desc' },
    });

    return products.map((product) => this.toProductModel(product));
  }

  private buildSearchFilter(search?: string): Prisma.ProductWhereInput {
    const normalizedSearch = search?.trim();

    if (!normalizedSearch) {
      return {};
    }

    return {
      OR: [
        {
          name: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          sku: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          organization: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
      ],
    };
  }

  async findOne(userBusinessId: string, id: string): Promise<ProductModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const product = await this.prisma.product.findFirst({
      where: { id, storeId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.toProductModel(product);
  }

  async create(
    userBusinessId: string,
    input: CreateProductInput,
  ): Promise<ProductModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const name = input.name.trim();
    const description = input.description.trim();

    if (!name) {
      throw new BadRequestException('Product name is required');
    }

    if (!description) {
      throw new BadRequestException('Product description is required');
    }

    const product = await this.prisma.product.create({
      data: {
        storeId,
        name,
        description,
        sku: this.normalizeOptional(input.sku),
        price: this.normalizePrice(input.price),
        organization: this.normalizeOptional(input.organization),
      },
    });

    return this.toProductModel(product);
  }

  async update(
    userBusinessId: string,
    id: string,
    input: UpdateProductInput,
  ): Promise<ProductModel> {
    const data: {
      name?: string;
      description?: string;
      sku?: string | null;
      price?: Prisma.Decimal | null;
      organization?: string | null;
    } = {};

    if (input.name !== undefined) {
      const name = input.name?.trim() ?? '';

      if (!name) {
        throw new BadRequestException('Product name is required');
      }

      data.name = name;
    }

    if (input.description !== undefined) {
      const description = input.description?.trim() ?? '';

      if (!description) {
        throw new BadRequestException('Product description is required');
      }

      data.description = description;
    }

    if (input.sku !== undefined) {
      data.sku = this.normalizeOptional(input.sku);
    }

    if (input.price !== undefined) {
      data.price = this.normalizePrice(input.price);
    }

    if (input.organization !== undefined) {
      data.organization = this.normalizeOptional(input.organization);
    }

    if (!Object.keys(data).length) {
      throw new BadRequestException('At least one product field is required');
    }

    const storeId = await this.getEditableStoreId(userBusinessId, id);
    const result = await this.prisma.product.updateMany({
      where: { id, storeId, isSample: false },
      data,
    });

    if (!result.count) {
      throw new NotFoundException('Product not found');
    }

    return this.findOne(userBusinessId, id);
  }

  async updateImagePath(
    userBusinessId: string,
    id: string,
    imagePath: string | null,
  ): Promise<ProductModel> {
    const storeId = await this.getEditableStoreId(userBusinessId, id);
    const result = await this.prisma.product.updateMany({
      where: { id, storeId, isSample: false },
      data: { imagePath },
    });

    if (!result.count) {
      throw new NotFoundException('Product not found');
    }

    return this.findOne(userBusinessId, id);
  }

  async remove(userBusinessId: string, id: string): Promise<boolean> {
    const storeId = await this.getEditableStoreId(userBusinessId, id);
    const result = await this.prisma.product.deleteMany({
      where: { id, storeId, isSample: false },
    });

    if (!result.count) {
      throw new NotFoundException('Product not found');
    }

    return true;
  }

  private async getEditableStoreId(
    userBusinessId: string,
    productId: string,
  ): Promise<string> {
    const storeId = await this.getStoreId(userBusinessId);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, storeId },
      select: { isSample: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.isSample) {
      throw new BadRequestException('Sample products cannot be modified');
    }

    return storeId;
  }

  private async getStoreId(userBusinessId: string): Promise<string> {
    const store = await this.prisma.store.findUnique({
      where: { userBusinessId },
      select: { id: true },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store.id;
  }

  private normalizePrice(
    value: number | null | undefined,
  ): Prisma.Decimal | null {
    if (value === undefined || value === null) {
      return null;
    }

    if (!Number.isFinite(value) || value < 0 || value > 99_999_999.99) {
      throw new BadRequestException(
        'Product price must be a valid non-negative amount',
      );
    }

    return new Prisma.Decimal(value.toString());
  }

  private toProductModel<T extends { price: Prisma.Decimal | null }>(
    product: T,
  ) {
    return {
      ...product,
      price: product.price?.toNumber() ?? null,
    };
  }

  private normalizeOptional(value: string | null | undefined): string | null {
    return value?.trim() || null;
  }
}
