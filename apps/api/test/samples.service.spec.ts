import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { SamplesService } from '../src/modules/samples/samples.service.js';
import { SAMPLE_PRODUCTS } from '../src/modules/samples/sample-catalog.js';
import { SAMPLE_BOT_REPLY_CONFIGURATIONS } from '../src/modules/samples/sample-bot-manager.js';

describe('SamplesService', () => {
  const findStore = vi.fn();
  const productFindMany = vi.fn();
  const productFindFirst = vi.fn();
  const productUpsert = vi.fn();
  const productDelete = vi.fn();
  const productDeleteMany = vi.fn();
  const productCount = vi.fn();
  const knowledgeUpsert = vi.fn();
  const knowledgeDeleteMany = vi.fn();
  const botReplyConfigurationUpsert = vi.fn();
  const botReplyMessageCount = vi.fn();
  const botReplyMessageCreate = vi.fn();
  const botReplyFollowUpCreate = vi.fn();

  const tx = {
    product: {
      upsert: productUpsert,
      delete: productDelete,
      deleteMany: productDeleteMany,
      count: productCount,
    },
    knowledgeArticle: {
      upsert: knowledgeUpsert,
      deleteMany: knowledgeDeleteMany,
    },
    botReplyConfiguration: {
      upsert: botReplyConfigurationUpsert,
    },
    botReplyMessage: {
      count: botReplyMessageCount,
      create: botReplyMessageCreate,
    },
    botReplyFollowUp: {
      create: botReplyFollowUpCreate,
    },
  };

  const transaction = vi.fn(
    async (callback: (transaction: typeof tx) => Promise<unknown>) =>
      callback(tx),
  );

  const service = new SamplesService({
    store: { findUnique: findStore },
    product: {
      findMany: productFindMany,
      findFirst: productFindFirst,
    },
    $transaction: transaction,
  } as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();

    findStore.mockResolvedValue({ id: 'seller-store' });
    productFindMany.mockResolvedValue([]);
    productFindFirst.mockResolvedValue(null);
    productUpsert.mockResolvedValue({
      id: 'sample-product-id',
      isSample: true,
    });
    productDelete.mockResolvedValue({});
    productDeleteMany.mockResolvedValue({ count: 0 });
    productCount.mockResolvedValue(1);
    knowledgeUpsert.mockResolvedValue({ isSample: true });
    knowledgeDeleteMany.mockResolvedValue({ count: 0 });
    botReplyConfigurationUpsert.mockResolvedValue({
      id: 'sample-configuration-id',
      isSample: true,
    });
    botReplyMessageCount.mockResolvedValue(0);
    botReplyMessageCreate.mockResolvedValue({
      id: 'sample-message-id',
    });
    botReplyFollowUpCreate.mockResolvedValue({
      id: 'sample-follow-up-id',
    });
  });

  describe('findAll', () => {
    it('should return the canonical catalog with persisted sample status', async () => {
      productFindMany.mockResolvedValue([
        {
          id: 'sample-product-id',
          sampleKey: 'sample-smart-door-lock',
        },
      ]);

      const result = await service.findAll('seller-id');

      expect(result).toHaveLength(SAMPLE_PRODUCTS.length);
      expect(
        result.find(
          (product) => product.sampleKey === 'sample-smart-door-lock',
        ),
      ).toMatchObject({
        added: true,
        productId: 'sample-product-id',
      });

      expect(
        result.find(
          (product) => product.sampleKey === 'sample-smart-wifi-router',
        ),
      ).toMatchObject({
        added: false,
        productId: null,
      });

      expect(productFindMany).toHaveBeenCalledWith({
        where: {
          storeId: 'seller-store',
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
    });
  });

  describe('add', () => {
    it('should import a sample product and its knowledge in one transaction', async () => {
      productFindMany.mockResolvedValue([
        {
          id: 'sample-product-id',
          sampleKey: 'sample-smart-wifi-router',
        },
      ]);

      const result = await service.add('seller-id', 'sample-smart-wifi-router');

      expect(result.added).toBe(true);
      expect(transaction).toHaveBeenCalledOnce();

      expect(productUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            storeId_sampleKey: {
              storeId: 'seller-store',
              sampleKey: 'sample-smart-wifi-router',
            },
          },
          create: expect.objectContaining({
            storeId: 'seller-store',
            name: 'Smart Wi-Fi Router',
            price: 129,
            isSample: true,
            sampleKey: 'sample-smart-wifi-router',
          }),
          update: {
            price: 129,
          },
        }),
      );

      expect(knowledgeUpsert).toHaveBeenCalledTimes(3);

      expect(knowledgeUpsert).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          create: expect.objectContaining({
            productId: 'sample-product-id',
            sampleKey: 'setting-up-guest-network',
          }),
          update: { productId: 'sample-product-id' },
        }),
      );

      expect(knowledgeUpsert).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          create: expect.objectContaining({
            productId: 'sample-product-id',
            sampleKey: 'changing-wi-fi-password',
          }),
          update: { productId: 'sample-product-id' },
        }),
      );

      expect(knowledgeUpsert).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          create: expect.objectContaining({
            productId: 'sample-product-id',
            sampleKey: 'firmware-update-guide',
          }),
          update: { productId: 'sample-product-id' },
        }),
      );

      expect(botReplyConfigurationUpsert).toHaveBeenCalledWith({
        where: {
          storeId_productId: {
            storeId: 'seller-store',
            productId: 'sample-product-id',
          },
        },
        create: {
          storeId: 'seller-store',
          productId: 'sample-product-id',
          isSample: true,
        },
        update: {},
      });

      expect(botReplyMessageCreate).toHaveBeenCalledWith({
        data: {
          configurationId: 'sample-configuration-id',
          position: 0,
          question: 'Where is my order?',
          answer:
            'Use your tracking number to check the order status on our portal.',
        },
      });

      expect(botReplyFollowUpCreate).toHaveBeenCalledWith({
        data: {
          messageId: 'sample-message-id',
          parentFollowUpId: null,
          position: 0,
          prompt: "I don't have a tracking number",
          answer:
            'Please provide your order number or email associated with the purchase.',
        },
      });
    });

    it('should reject an invalid sample key', async () => {
      await expect(service.add('seller-id', 'invalid-sample')).rejects.toThrow(
        'Invalid sample product',
      );

      expect(transaction).not.toHaveBeenCalled();
    });

    it('should not import samples when the seller has no store', async () => {
      findStore.mockResolvedValue(null);

      await expect(
        service.add('seller-id', 'sample-smart-door-lock'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(transaction).not.toHaveBeenCalled();
    });
  });

  describe('addAll', () => {
    it('should import all sample products in one transaction', async () => {
      productFindMany.mockResolvedValue(
        SAMPLE_PRODUCTS.map((product) => ({
          id: `id-${product.sampleKey}`,
          sampleKey: product.sampleKey,
        })),
      );

      const result = await service.addAll('seller-id');

      expect(result).toHaveLength(SAMPLE_PRODUCTS.length);
      expect(result.every((product) => product.added)).toBe(true);
      expect(productUpsert).toHaveBeenCalledTimes(SAMPLE_PRODUCTS.length);
      expect(botReplyConfigurationUpsert).toHaveBeenCalledTimes(
        SAMPLE_BOT_REPLY_CONFIGURATIONS.length,
      );
      expect(botReplyMessageCreate).toHaveBeenCalledTimes(
        SAMPLE_BOT_REPLY_CONFIGURATIONS.length,
      );
      expect(botReplyFollowUpCreate).toHaveBeenCalledTimes(
        SAMPLE_BOT_REPLY_CONFIGURATIONS.length,
      );
      expect(transaction).toHaveBeenCalledOnce();
    });
  });

  describe('remove', () => {
    it('should remove only sample-owned knowledge and its sample product', async () => {
      productFindFirst.mockResolvedValue({
        id: 'sample-product-id',
      });
      productCount.mockResolvedValue(1);

      await expect(
        service.remove('seller-id', 'sample-smart-door-lock'),
      ).resolves.toBe(true);

      expect(productFindFirst).toHaveBeenCalledWith({
        where: {
          storeId: 'seller-store',
          sampleKey: 'sample-smart-door-lock',
          isSample: true,
        },
        select: {
          id: true,
        },
      });

      expect(knowledgeDeleteMany).toHaveBeenCalledWith({
        where: {
          storeId: 'seller-store',
          productId: 'sample-product-id',
          isSample: true,
        },
      });

      expect(productDelete).toHaveBeenCalledWith({
        where: {
          id: 'sample-product-id',
        },
      });

      expect(knowledgeDeleteMany).toHaveBeenCalledTimes(1);
    });

    it('should remove shared sample knowledge when no sample products remain', async () => {
      productFindFirst.mockResolvedValue({
        id: 'sample-product-id',
      });
      productCount.mockResolvedValue(0);

      await service.remove('seller-id', 'sample-smart-door-lock');

      expect(knowledgeDeleteMany).toHaveBeenCalledTimes(2);
      expect(knowledgeDeleteMany).toHaveBeenLastCalledWith({
        where: {
          storeId: 'seller-store',
          productId: null,
          isSample: true,
        },
      });
    });

    it('should not remove a product that is not sample-owned', async () => {
      productFindFirst.mockResolvedValue(null);

      await expect(
        service.remove('seller-id', 'sample-smart-door-lock'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(transaction).not.toHaveBeenCalled();
    });
  });

  describe('removeAll', () => {
    it('should delete all sample-owned knowledge and products within the seller store', async () => {
      await expect(service.removeAll('seller-id')).resolves.toBe(true);

      expect(transaction).toHaveBeenCalledOnce();

      expect(knowledgeDeleteMany).toHaveBeenCalledWith({
        where: {
          storeId: 'seller-store',
          isSample: true,
        },
      });

      expect(productDeleteMany).toHaveBeenCalledWith({
        where: {
          storeId: 'seller-store',
          isSample: true,
        },
      });
    });
  });
});
