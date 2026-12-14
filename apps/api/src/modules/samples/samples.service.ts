import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  SAMPLE_KNOWLEDGE_ARTICLES,
  SAMPLE_PRODUCTS,
} from './sample-catalog.js';
import { SAMPLE_BOT_REPLY_CONFIGURATIONS } from './sample-bot-manager.js';
import type {
  SampleBotReplyConfigurationTemplate,
  SampleBotReplyFollowUpTemplate,
} from './sample-bot-manager.js';
import type { SampleProductModel } from './models/sample-product.model.js';

@Injectable()
export class SamplesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userBusinessId: string): Promise<SampleProductModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    const importedProducts = await this.prisma.product.findMany({
      where: {
        storeId,
        isSample: true,
        sampleKey: {
          in: SAMPLE_PRODUCTS.map((product) => product.sampleKey),
        },
      },
      select: {
        id: true,
        sampleKey: true,
      },
    });

    const importedByKey = new Map(
      importedProducts.map((product) => [product.sampleKey, product.id]),
    );

    return SAMPLE_PRODUCTS.map((template) => ({
      ...template,
      added: importedByKey.has(template.sampleKey),
      productId: importedByKey.get(template.sampleKey) ?? null,
    }));
  }

  async add(
    userBusinessId: string,
    sampleKey: string,
  ): Promise<SampleProductModel> {
    const template = this.getTemplate(sampleKey);
    const storeId = await this.getStoreId(userBusinessId);

    await this.prisma.$transaction((tx) =>
      this.importSampleProduct(tx, storeId, template),
    );

    return this.findOne(userBusinessId, sampleKey);
  }

  async addAll(userBusinessId: string): Promise<SampleProductModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    await this.prisma.$transaction(async (tx) => {
      for (const template of SAMPLE_PRODUCTS) {
        await this.importSampleProduct(tx, storeId, template);
      }
    });

    return this.findAll(userBusinessId);
  }

  async remove(userBusinessId: string, sampleKey: string): Promise<boolean> {
    this.getTemplate(sampleKey);
    const storeId = await this.getStoreId(userBusinessId);

    const product = await this.prisma.product.findFirst({
      where: {
        storeId,
        sampleKey,
        isSample: true,
      },
      select: {
        id: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Sample product not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.knowledgeArticle.deleteMany({
        where: {
          storeId,
          productId: product.id,
          isSample: true,
        },
      });

      await tx.product.delete({
        where: {
          id: product.id,
        },
      });

      const remainingSamples = await tx.product.count({
        where: {
          storeId,
          isSample: true,
        },
      });

      if (!remainingSamples) {
        await tx.knowledgeArticle.deleteMany({
          where: {
            storeId,
            productId: null,
            isSample: true,
          },
        });
      }
    });

    return true;
  }

  async removeAll(userBusinessId: string): Promise<boolean> {
    const storeId = await this.getStoreId(userBusinessId);

    await this.prisma.$transaction(async (tx) => {
      await tx.knowledgeArticle.deleteMany({
        where: {
          storeId,
          isSample: true,
        },
      });

      await tx.product.deleteMany({
        where: {
          storeId,
          isSample: true,
        },
      });
    });

    return true;
  }

  private async findOne(
    userBusinessId: string,
    sampleKey: string,
  ): Promise<SampleProductModel> {
    const products = await this.findAll(userBusinessId);
    const product = products.find((item) => item.sampleKey === sampleKey);

    if (!product) {
      throw new NotFoundException('Sample product not found');
    }

    return product;
  }

  private async importSampleProduct(
    tx: Prisma.TransactionClient,
    storeId: string,
    template: (typeof SAMPLE_PRODUCTS)[number],
  ): Promise<void> {
    const product = await tx.product.upsert({
      where: {
        storeId_sampleKey: {
          storeId,
          sampleKey: template.sampleKey,
        },
      },
      create: {
        storeId,
        name: template.title,
        description: template.description,
        organization: template.provider,
        price: template.price,
        isSample: true,
        sampleKey: template.sampleKey,
      },
      update: {
        price: template.price,
      },
    });

    if (!product.isSample) {
      throw new ConflictException(
        'A non-sample product already uses this sample key',
      );
    }

    const articleTemplates = SAMPLE_KNOWLEDGE_ARTICLES.filter(
      (article) => article.productSampleKey === template.sampleKey,
    );

    for (const article of articleTemplates) {
      const knowledgeArticle = await tx.knowledgeArticle.upsert({
        where: {
          storeId_sampleKey: {
            storeId,
            sampleKey: article.sampleKey,
          },
        },
        create: {
          storeId,
          productId: product.id,
          title: article.title,
          topic: article.topic,
          content: article.content,
          isSample: true,
          sampleKey: article.sampleKey,
        },
        update: {
          productId: product.id,
        },
      });

      if (!knowledgeArticle.isSample) {
        throw new ConflictException(
          'A non-sample knowledge article already uses this sample key',
        );
      }
    }

    const botReplyTemplate = SAMPLE_BOT_REPLY_CONFIGURATIONS.find(
      (item) => item.productSampleKey === template.sampleKey,
    );

    if (botReplyTemplate) {
      await this.importSampleBotReplyConfiguration(
        tx,
        storeId,
        product.id,
        botReplyTemplate,
      );
    }
  }

  private async importSampleBotReplyConfiguration(
    tx: Prisma.TransactionClient,
    storeId: string,
    productId: string,
    template: SampleBotReplyConfigurationTemplate,
  ): Promise<void> {
    const configuration = await tx.botReplyConfiguration.upsert({
      where: {
        storeId_productId: {
          storeId,
          productId,
        },
      },
      create: {
        storeId,
        productId,
        isSample: true,
      },
      update: {},
    });

    if (!configuration.isSample) {
      throw new ConflictException(
        'A non-sample bot reply configuration already exists for this product',
      );
    }

    const existingMessageCount = await tx.botReplyMessage.count({
      where: {
        configurationId: configuration.id,
      },
    });

    if (existingMessageCount > 0) {
      return;
    }

    for (let position = 0; position < template.messages.length; position += 1) {
      const message = template.messages[position];

      const createdMessage = await tx.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position,
          question: message.question,
          answer: message.answer,
        },
      });

      await this.createSampleBotReplyFollowUps(
        tx,
        createdMessage.id,
        null,
        message.followUps,
      );
    }
  }

  private async createSampleBotReplyFollowUps(
    tx: Prisma.TransactionClient,
    messageId: string,
    parentFollowUpId: string | null,
    followUps: SampleBotReplyFollowUpTemplate[],
  ): Promise<void> {
    for (let position = 0; position < followUps.length; position += 1) {
      const followUp = followUps[position];

      const createdFollowUp = await tx.botReplyFollowUp.create({
        data: {
          messageId,
          parentFollowUpId,
          position,
          prompt: followUp.prompt,
          answer: followUp.answer,
        },
      });

      await this.createSampleBotReplyFollowUps(
        tx,
        messageId,
        createdFollowUp.id,
        followUp.nestedFollowUps,
      );
    }
  }

  private getTemplate(sampleKey: string) {
    const template = SAMPLE_PRODUCTS.find(
      (product) => product.sampleKey === sampleKey,
    );

    if (!template) {
      throw new BadRequestException('Invalid sample product');
    }

    return template;
  }

  private async getStoreId(userBusinessId: string): Promise<string> {
    const store = await this.prisma.store.findUnique({
      where: {
        userBusinessId,
      },
      select: {
        id: true,
      },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store.id;
  }
}
