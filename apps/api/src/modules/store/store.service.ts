import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpdateStoreInput } from './dto/update-store.input.js';
import type { StoreModel } from './models/store.model.js';
import type { StoreSearchResultModel } from './models/store-search-result.model.js';

const DEFAULT_STORE_DESCRIPTION =
  'Welcome to our store! We offer quality products and services with a focus on customer satisfaction.';

@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  async getStoreId(userBusinessId: string): Promise<string> {
    const store = await this.prisma.store.findUnique({
      where: { userBusinessId },
      select: { id: true },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store.id;
  }

  async searchStores(query: string): Promise<StoreSearchResultModel[]> {
    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      return [];
    }

    return this.prisma.store.findMany({
      where: {
        name: {
          contains: normalizedQuery,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        name: true,
        description: true,
        slug: true,
      },
      orderBy: {
        name: 'asc',
      },
      take: 3,
    });
  }

  async createForBusiness(
    userBusinessId: string,
    name: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const slug = await this.createSlug(name, transaction);

    await transaction.store.create({
      data: {
        userBusinessId,
        name: name.trim(),
        description: DEFAULT_STORE_DESCRIPTION,
        slug,
      },
    });
  }

  async findByOwner(userBusinessId: string): Promise<StoreModel> {
    const store = await this.prisma.store.findUnique({
      where: { userBusinessId },
      include: {
        userBusiness: {
          select: {
            username: true,
            createdAt: true,
          },
        },
      },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return {
      id: store.id,
      name: store.name,
      description: store.description,
      slug: store.slug,
      username: store.userBusiness.username ?? '',
      accountCreatedAt: store.userBusiness.createdAt,
    };
  }

  async update(
    userBusinessId: string,
    input: UpdateStoreInput,
  ): Promise<StoreModel> {
    const name = input.name.trim();
    const description = input.description.trim();

    if (!name) {
      throw new BadRequestException('Store name is required');
    }

    if (!description) {
      throw new BadRequestException('Store description is required');
    }

    try {
      await this.prisma.$transaction(async (transaction) => {
        const store = await transaction.store.findUnique({
          where: { userBusinessId },
          select: {
            id: true,
            name: true,
            slug: true,
          },
        });

        if (!store) {
          throw new NotFoundException('Store not found');
        }

        const slug =
          store.name === name
            ? store.slug
            : await this.createSlug(name, transaction, store.id);

        await transaction.store.update({
          where: { id: store.id },
          data: { name, description, slug },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Store name already exists');
      }

      throw error;
    }

    return this.findByOwner(userBusinessId);
  }

  private async createSlug(
    name: string,
    transaction: Prisma.TransactionClient,
    excludeStoreId?: string,
  ): Promise<string> {
    const normalizedName =
      name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'store';

    const baseSlug = `${normalizedName}-support`;

    let slug = baseSlug;
    let suffix = 2;

    while (true) {
      const existingStore = await transaction.store.findUnique({
        where: { slug },
        select: { id: true },
      });

      if (!existingStore || existingStore.id === excludeStoreId) {
        break;
      }

      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    return slug;
  }
}
