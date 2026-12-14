import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateProductInput } from './dto/create-product.input.js';
import type { UpdateProductInput } from './dto/update-product.input.js';
import type { ProductModel } from './models/product.model.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userBusinessId: string): Promise<ProductModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    return this.prisma.product.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userBusinessId: string, id: string): Promise<ProductModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const product = await this.prisma.product.findFirst({
      where: { id, storeId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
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

    return this.prisma.product.create({
      data: {
        storeId,
        name,
        description,
        sku: this.normalizeOptional(input.sku),
        organization: this.normalizeOptional(input.organization),
      },
    });
  }

  async update(
    userBusinessId: string,
    id: string,
    input: UpdateProductInput,
  ): Promise<ProductModel> {
    const storeId = await this.getEditableStoreId(userBusinessId, id);
    const data: {
      name?: string;
      description?: string;
      sku?: string | null;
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

    if (input.organization !== undefined) {
      data.organization = this.normalizeOptional(input.organization);
    }

    if (!Object.keys(data).length) {
      throw new BadRequestException('At least one product field is required');
    }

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

  private normalizeOptional(value: string | null | undefined): string | null {
    return value?.trim() || null;
  }
}
