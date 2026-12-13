import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateKnowledgeArticleInput } from './dto/create-knowledge-article.input.js';
import type { UpdateKnowledgeArticleInput } from './dto/update-knowledge-article.input.js';
import type { KnowledgeArticleModel } from './models/knowledge-article.model.js';

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userBusinessId: string): Promise<KnowledgeArticleModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    return this.prisma.knowledgeArticle.findMany({
      where: { storeId },
      include: { product: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(
    userBusinessId: string,
    id: string,
  ): Promise<KnowledgeArticleModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const article = await this.prisma.knowledgeArticle.findFirst({
      where: { id, storeId },
      include: { product: { select: { name: true } } },
    });

    if (!article) {
      throw new NotFoundException('Knowledge article not found');
    }

    return article;
  }

  async create(
    userBusinessId: string,
    input: CreateKnowledgeArticleInput,
  ): Promise<KnowledgeArticleModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const title = input.title.trim();
    const content = input.content.trim();

    if (!title) {
      throw new BadRequestException('Article title is required');
    }

    if (!content) {
      throw new BadRequestException('Article content is required');
    }

    const productId = input.productId?.trim() || null;

    if (productId) {
      await this.validateProduct(storeId, productId);
    }

    return this.prisma.knowledgeArticle.create({
      data: {
        storeId,
        title,
        topic: input.topic?.trim() ?? '',
        content,
        productId,
      },
      include: { product: { select: { name: true } } },
    });
  }

  async update(
    userBusinessId: string,
    id: string,
    input: UpdateKnowledgeArticleInput,
  ): Promise<KnowledgeArticleModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const data: {
      title?: string;
      topic?: string;
      content?: string;
      productId?: string | null;
    } = {};

    if (input.title !== undefined) {
      const title = input.title?.trim() ?? '';

      if (!title) {
        throw new BadRequestException('Article title is required');
      }

      data.title = title;
    }

    if (input.topic !== undefined) {
      data.topic = input.topic?.trim() ?? '';
    }

    if (input.content !== undefined) {
      const content = input.content?.trim() ?? '';

      if (!content) {
        throw new BadRequestException('Article content is required');
      }

      data.content = content;
    }

    if (input.productId !== undefined) {
      data.productId = input.productId?.trim() || null;

      if (data.productId) {
        await this.validateProduct(storeId, data.productId);
      }
    }

    if (!Object.keys(data).length) {
      throw new BadRequestException('At least one article field is required');
    }

    const result = await this.prisma.knowledgeArticle.updateMany({
      where: { id, storeId },
      data,
    });

    if (!result.count) {
      throw new NotFoundException('Knowledge article not found');
    }

    return this.findOne(userBusinessId, id);
  }

  async remove(userBusinessId: string, id: string): Promise<boolean> {
    const storeId = await this.getStoreId(userBusinessId);
    const result = await this.prisma.knowledgeArticle.deleteMany({
      where: { id, storeId },
    });

    if (!result.count) {
      throw new NotFoundException('Knowledge article not found');
    }

    return true;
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

  private async validateProduct(storeId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, storeId },
      select: { id: true },
    });

    if (!product) {
      throw new BadRequestException('Product not found in this store');
    }
  }
}
