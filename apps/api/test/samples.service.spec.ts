import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { SamplesService } from '../src/modules/samples/samples.service.js';
import {
  SAMPLE_KNOWLEDGE_ARTICLES,
  SAMPLE_PRODUCTS,
} from '../src/modules/samples/sample-catalog.js';
import {
  SAMPLE_BOT_REPLY_CONFIGURATIONS,
  type SampleBotReplyFollowUpTemplate,
} from '../src/modules/samples/sample-bot-manager.js';

function countSampleFollowUps(
  followUps: SampleBotReplyFollowUpTemplate[],
): number {
  return followUps.reduce(
    (total, followUp) =>
      total + 1 + countSampleFollowUps(followUp.nestedFollowUps),
    0,
  );
}

describe('SamplesService', () => {
  const service = new SamplesService(prisma);

  describe('findAll', () => {
    it('should return the catalog with persisted sample status', async () => {
      const seller = await createBusinessFixture();

      const initialResult = await service.findAll(seller.id);

      expect(initialResult).toHaveLength(SAMPLE_PRODUCTS.length);
      expect(initialResult.every((product) => !product.added)).toBe(true);

      const product = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'Smart Door Lock',
          description: 'Sample product',
          sampleKey: 'sample-smart-door-lock',
          isSample: true,
        },
      });

      const result = await service.findAll(seller.id);

      expect(
        result.find((item) => item.sampleKey === 'sample-smart-door-lock'),
      ).toMatchObject({
        added: true,
        productId: product.id,
      });

      expect(
        result.find((item) => item.sampleKey === 'sample-smart-wifi-router'),
      ).toMatchObject({
        added: false,
        productId: null,
      });
    });

    it('should reject listing samples when the seller has no store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(service.findAll(seller.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('add', () => {
    it('should import a sample product, knowledge, and bot configuration', async () => {
      const seller = await createBusinessFixture();

      const result = await service.add(seller.id, 'sample-smart-wifi-router');

      expect(result).toMatchObject({
        sampleKey: 'sample-smart-wifi-router',
        title: 'Smart Wi-Fi Router',
        added: true,
      });
      expect(result.productId).toBeTruthy();

      const product = await prisma.product.findUnique({
        where: { id: result.productId! },
      });

      expect(product).toMatchObject({
        storeId: seller.store!.id,
        name: 'Smart Wi-Fi Router',
        organization: 'Nexora Networks',
        isSample: true,
        sampleKey: 'sample-smart-wifi-router',
      });
      expect(product?.price?.toNumber()).toBe(129);

      const articleTemplates = SAMPLE_KNOWLEDGE_ARTICLES.filter(
        (article) => article.productSampleKey === 'sample-smart-wifi-router',
      );

      const savedArticles = await prisma.knowledgeArticle.findMany({
        where: {
          storeId: seller.store!.id,
          productId: result.productId!,
          isSample: true,
        },
      });

      expect(savedArticles).toHaveLength(articleTemplates.length);

      for (const template of articleTemplates) {
        expect(
          savedArticles.some(
            (article) => article.sampleKey === template.sampleKey,
          ),
        ).toBe(true);
      }

      const configuration = await prisma.botReplyConfiguration.findUnique({
        where: {
          storeId_productId: {
            storeId: seller.store!.id,
            productId: result.productId!,
          },
        },
      });

      expect(configuration?.isSample).toBe(true);

      const messageTemplates = SAMPLE_BOT_REPLY_CONFIGURATIONS.find(
        (item) => item.productSampleKey === 'sample-smart-wifi-router',
      )!.messages;

      const savedMessages = await prisma.botReplyMessage.findMany({
        where: { configurationId: configuration!.id },
      });

      expect(savedMessages).toHaveLength(messageTemplates.length);

      const expectedFollowUpCount = messageTemplates.reduce(
        (total, message) => total + countSampleFollowUps(message.followUps),
        0,
      );

      expect(
        await prisma.botReplyFollowUp.count({
          where: {
            message: {
              is: { configurationId: configuration!.id },
            },
          },
        }),
      ).toBe(expectedFollowUpCount);
    });

    it('should not duplicate records when importing the same sample again', async () => {
      const seller = await createBusinessFixture();

      const firstResult = await service.add(
        seller.id,
        'sample-smart-wifi-router',
      );

      const configuration = await prisma.botReplyConfiguration.findUnique({
        where: {
          storeId_productId: {
            storeId: seller.store!.id,
            productId: firstResult.productId!,
          },
        },
      });

      const message = await prisma.botReplyMessage.findFirst({
        where: { configurationId: configuration!.id },
      });

      await prisma.botReplyMessage.update({
        where: { id: message!.id },
        data: { question: 'Customized question?' },
      });

      const secondResult = await service.add(
        seller.id,
        'sample-smart-wifi-router',
      );

      expect(secondResult.productId).toBe(firstResult.productId);

      expect(
        await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            sampleKey: 'sample-smart-wifi-router',
          },
        }),
      ).toBe(1);

      expect(
        await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            productId: firstResult.productId!,
            isSample: true,
          },
        }),
      ).toBe(3);

      expect(
        await prisma.botReplyMessage.count({
          where: { configurationId: configuration!.id },
        }),
      ).toBe(3);

      expect(
        await prisma.botReplyMessage.findUnique({
          where: { id: message!.id },
        }),
      ).toMatchObject({ question: 'Customized question?' });
    });

    it('should reject an invalid sample key', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.add(seller.id, 'invalid-sample'),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.product.count()).toBe(0);
    });

    it('should not import samples when the seller has no store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(
        service.add(seller.id, 'sample-smart-door-lock'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.product.count()).toBe(0);
    });

    it('should roll back when a user-owned product already uses the sample key', async () => {
      const seller = await createBusinessFixture();

      const existingProduct = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'My Router',
          description: 'User-owned product',
          sampleKey: 'sample-smart-wifi-router',
          isSample: false,
          price: 50,
        },
      });

      await expect(
        service.add(seller.id, 'sample-smart-wifi-router'),
      ).rejects.toBeInstanceOf(ConflictException);

      const savedProduct = await prisma.product.findUnique({
        where: { id: existingProduct.id },
      });

      expect(savedProduct?.name).toBe('My Router');
      expect(savedProduct?.price?.toNumber()).toBe(50);

      expect(
        await prisma.knowledgeArticle.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);
    });

    it('should roll back the product import when a user-owned article uses a sample key', async () => {
      const seller = await createBusinessFixture();

      const existingArticle = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'My Article',
          topic: 'General',
          content: 'User-owned content',
          sampleKey: 'setting-up-guest-network',
          isSample: false,
        },
      });

      await expect(
        service.add(seller.id, 'sample-smart-wifi-router'),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(
        await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            sampleKey: 'sample-smart-wifi-router',
          },
        }),
      ).toBe(0);

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: existingArticle.id },
      });

      expect(savedArticle).toMatchObject({
        title: 'My Article',
        productId: null,
        isSample: false,
      });
    });

    it('should roll back imported articles when a user-owned bot configuration exists', async () => {
      const seller = await createBusinessFixture();

      const product = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'Smart Wi-Fi Router',
          description: 'Sample product',
          sampleKey: 'sample-smart-wifi-router',
          isSample: true,
        },
      });

      const configuration = await prisma.botReplyConfiguration.create({
        data: {
          storeId: seller.store!.id,
          productId: product.id,
          isSample: false,
        },
      });

      await expect(
        service.add(seller.id, 'sample-smart-wifi-router'),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(
        await prisma.knowledgeArticle.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);

      expect(
        await prisma.botReplyConfiguration.findUnique({
          where: { id: configuration.id },
        }),
      ).toMatchObject({ isSample: false });

      expect(await prisma.botReplyMessage.count()).toBe(0);
    });
  });

  describe('addAll', () => {
    it('should import all sample products and their related data', async () => {
      const seller = await createBusinessFixture();

      const result = await service.addAll(seller.id);

      expect(result).toHaveLength(SAMPLE_PRODUCTS.length);
      expect(result.every((product) => product.added)).toBe(true);

      expect(
        await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(SAMPLE_PRODUCTS.length);

      const expectedArticleCount = SAMPLE_KNOWLEDGE_ARTICLES.filter(
        (article) => article.productSampleKey !== null,
      ).length;

      expect(
        await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(expectedArticleCount);

      expect(
        await prisma.botReplyConfiguration.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(SAMPLE_BOT_REPLY_CONFIGURATIONS.length);

      const expectedMessageCount = SAMPLE_BOT_REPLY_CONFIGURATIONS.reduce(
        (total, configuration) => total + configuration.messages.length,
        0,
      );

      const expectedFollowUpCount = SAMPLE_BOT_REPLY_CONFIGURATIONS.reduce(
        (total, configuration) =>
          total +
          configuration.messages.reduce(
            (messageTotal, message) =>
              messageTotal + countSampleFollowUps(message.followUps),
            0,
          ),
        0,
      );

      expect(
        await prisma.botReplyMessage.count({
          where: {
            configuration: {
              is: { storeId: seller.store!.id },
            },
          },
        }),
      ).toBe(expectedMessageCount);

      expect(
        await prisma.botReplyFollowUp.count({
          where: {
            message: {
              is: {
                configuration: {
                  is: { storeId: seller.store!.id },
                },
              },
            },
          },
        }),
      ).toBe(expectedFollowUpCount);
    });

    it('should not duplicate imported data when importing all samples again', async () => {
      const seller = await createBusinessFixture();

      await service.addAll(seller.id);

      const initialCounts = {
        products: await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        articles: await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        configurations: await prisma.botReplyConfiguration.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        messages: await prisma.botReplyMessage.count({
          where: {
            configuration: {
              is: { storeId: seller.store!.id },
            },
          },
        }),
        followUps: await prisma.botReplyFollowUp.count({
          where: {
            message: {
              is: {
                configuration: {
                  is: { storeId: seller.store!.id },
                },
              },
            },
          },
        }),
      };

      await service.addAll(seller.id);

      expect({
        products: await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        articles: await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        configurations: await prisma.botReplyConfiguration.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
        messages: await prisma.botReplyMessage.count({
          where: {
            configuration: {
              is: { storeId: seller.store!.id },
            },
          },
        }),
        followUps: await prisma.botReplyFollowUp.count({
          where: {
            message: {
              is: {
                configuration: {
                  is: { storeId: seller.store!.id },
                },
              },
            },
          },
        }),
      }).toEqual(initialCounts);
    });
  });

  describe('remove', () => {
    it('should remove only sample-owned knowledge and the selected sample product', async () => {
      const seller = await createBusinessFixture();

      const imported = await service.add(seller.id, 'sample-smart-door-lock');

      const userArticle = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          productId: imported.productId!,
          title: 'My Custom Article',
          topic: 'Custom',
          content: 'User-owned content',
          isSample: false,
        },
      });

      await service.remove(seller.id, 'sample-smart-door-lock');

      expect(
        await prisma.product.findUnique({
          where: { id: imported.productId! },
        }),
      ).toBeNull();

      expect(
        await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            productId: imported.productId!,
            isSample: true,
          },
        }),
      ).toBe(0);

      const savedArticle = await prisma.knowledgeArticle.findUnique({
        where: { id: userArticle.id },
      });

      expect(savedArticle).toMatchObject({
        title: 'My Custom Article',
        isSample: false,
        productId: null,
      });
    });

    it('should retain shared sample knowledge while another sample product remains', async () => {
      const seller = await createBusinessFixture();

      await service.add(seller.id, 'sample-smart-door-lock');
      await service.add(seller.id, 'sample-smart-wifi-router');

      const sharedArticle = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Shared Sample Article',
          topic: 'General Guide',
          content: 'Shared sample content',
          isSample: true,
          sampleKey: 'test-shared-sample-article',
        },
      });

      await service.remove(seller.id, 'sample-smart-door-lock');

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: sharedArticle.id },
        }),
      ).not.toBeNull();

      expect(
        await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(1);
    });

    it('should remove shared sample knowledge when the last sample product is removed', async () => {
      const seller = await createBusinessFixture();

      await service.add(seller.id, 'sample-smart-door-lock');

      const sharedArticle = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Shared Sample Article',
          topic: 'General Guide',
          content: 'Shared sample content',
          isSample: true,
          sampleKey: 'test-shared-sample-article',
        },
      });

      await service.remove(seller.id, 'sample-smart-door-lock');

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: sharedArticle.id },
        }),
      ).toBeNull();
    });

    it('should not remove a product that is not sample-owned', async () => {
      const seller = await createBusinessFixture();
      const product = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'User Product',
          description: 'User-owned product',
        },
      });

      await expect(
        service.remove(seller.id, 'sample-smart-door-lock'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.product.findUnique({
          where: { id: product.id },
        }),
      ).not.toBeNull();
    });
  });

  describe('removeAll', () => {
    it('should delete sample-owned data while preserving user-owned records', async () => {
      const seller = await createBusinessFixture();

      await service.addAll(seller.id);

      const userProduct = await prisma.product.create({
        data: {
          storeId: seller.store!.id,
          name: 'User Product',
          description: 'User-owned product',
        },
      });

      const userArticle = await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          productId: userProduct.id,
          title: 'User Article',
          topic: 'General',
          content: 'User-owned content',
        },
      });

      await prisma.knowledgeArticle.create({
        data: {
          storeId: seller.store!.id,
          title: 'Shared Sample Article',
          topic: 'General Guide',
          content: 'Shared sample content',
          isSample: true,
          sampleKey: 'test-shared-sample-article',
        },
      });

      await expect(service.removeAll(seller.id)).resolves.toBe(true);

      expect(
        await prisma.product.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(0);

      expect(
        await prisma.knowledgeArticle.count({
          where: {
            storeId: seller.store!.id,
            isSample: true,
          },
        }),
      ).toBe(0);

      expect(
        await prisma.botReplyConfiguration.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);

      expect(
        await prisma.product.findUnique({
          where: { id: userProduct.id },
        }),
      ).not.toBeNull();

      expect(
        await prisma.knowledgeArticle.findUnique({
          where: { id: userArticle.id },
        }),
      ).not.toBeNull();
    });
  });
});
