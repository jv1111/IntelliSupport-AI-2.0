import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { BotManagerService } from '../src/modules/bot-manager/bot-manager.service.js';

const createConfigurationRecord = () => ({
  id: 'configuration-id',
  storeId: 'seller-store',
  productId: 'product-id',
  product: {
    id: 'product-id',
    name: 'CloudScale',
    organization: 'Stratos Systems',
    imagePath: null,
  },
  messages: [
    {
      id: 'message-id',
      position: 0,
      question: 'How can I begin?',
      answer: 'Create an account.',
      followUps: [
        {
          id: 'follow-up-id',
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
          childFollowUps: [
            {
              id: 'nested-follow-up-id',
              prompt: 'Where is the guide?',
              answer: 'Visit our website.',
            },
          ],
        },
      ],
    },
  ],
});

describe('BotManagerService', () => {
  const findStore = vi.fn();
  const settingUpsert = vi.fn();
  const productFindFirst = vi.fn();
  const configurationFindMany = vi.fn();
  const configurationFindFirst = vi.fn();
  const configurationCreate = vi.fn();
  const configurationUpdate = vi.fn();
  const configurationDeleteMany = vi.fn();
  const messageFindFirst = vi.fn();
  const messageFindMany = vi.fn();
  const messageCreate = vi.fn();
  const messageUpdate = vi.fn();
  const messageDeleteMany = vi.fn();
  const followUpFindMany = vi.fn();
  const followUpCreate = vi.fn();
  const followUpUpdate = vi.fn();
  const followUpDeleteMany = vi.fn();

  const transactionClient = {
    botReplyConfiguration: {
      create: configurationCreate,
      update: configurationUpdate,
    },
    botReplyMessage: {
      findMany: messageFindMany,
      create: messageCreate,
      update: messageUpdate,
      deleteMany: messageDeleteMany,
    },
    botReplyFollowUp: {
      findMany: followUpFindMany,
      create: followUpCreate,
      update: followUpUpdate,
      deleteMany: followUpDeleteMany,
    },
  };

  const transaction = vi.fn(
    async (callback: (tx: typeof transactionClient) => Promise<unknown>) =>
      callback(transactionClient),
  );

  const service = new BotManagerService({
    store: { findUnique: findStore },
    botSetting: { upsert: settingUpsert },
    product: { findFirst: productFindFirst },
    botReplyConfiguration: {
      findMany: configurationFindMany,
      findFirst: configurationFindFirst,
      create: configurationCreate,
      update: configurationUpdate,
      deleteMany: configurationDeleteMany,
    },
    botReplyMessage: {
      findFirst: messageFindFirst,
    },
    $transaction: transaction,
  } as unknown as PrismaService);

  beforeEach(() => {
    [
      findStore,
      settingUpsert,
      productFindFirst,
      configurationFindMany,
      configurationFindFirst,
      configurationCreate,
      configurationUpdate,
      configurationDeleteMany,
      messageFindFirst,
      messageFindMany,
      messageCreate,
      messageUpdate,
      messageDeleteMany,
      followUpFindMany,
      followUpCreate,
      followUpUpdate,
      followUpDeleteMany,
    ].forEach((mock) => mock.mockReset());

    transaction.mockReset();
    transaction.mockImplementation(async (callback) =>
      callback(transactionClient),
    );

    findStore.mockResolvedValue({ id: 'seller-store' });
  });

  describe('findSettings', () => {
    it('should return the default settings for the authenticated seller store', async () => {
      settingUpsert.mockResolvedValue({
        id: 'setting-id',
        storeId: 'seller-store',
        key: 'AI_SUPPORT_ASSISTANT',
        enabled: false,
      });

      const result = await service.findSettings('seller-id');

      expect(result).toHaveLength(2);
      expect(findStore).toHaveBeenCalledWith({
        where: { userBusinessId: 'seller-id' },
        select: { id: true },
      });
      expect(settingUpsert).toHaveBeenCalledTimes(2);
      expect(settingUpsert).toHaveBeenNthCalledWith(1, {
        where: {
          storeId_key: {
            storeId: 'seller-store',
            key: 'AI_SUPPORT_ASSISTANT',
          },
        },
        create: {
          storeId: 'seller-store',
          key: 'AI_SUPPORT_ASSISTANT',
          enabled: false,
        },
        update: {},
      });
      expect(settingUpsert).toHaveBeenNthCalledWith(2, {
        where: {
          storeId_key: {
            storeId: 'seller-store',
            key: 'INSTANT_CHAT_REPLY',
          },
        },
        create: {
          storeId: 'seller-store',
          key: 'INSTANT_CHAT_REPLY',
          enabled: false,
        },
        update: {},
      });
    });
  });

  describe('updateSetting', () => {
    it('should update a bot setting within the authenticated seller store', async () => {
      const setting = {
        id: 'setting-id',
        storeId: 'seller-store',
        key: 'AI_SUPPORT_ASSISTANT',
        enabled: true,
      };
      settingUpsert.mockResolvedValue(setting);

      await expect(
        service.updateSetting('seller-id', {
          key: 'AI_SUPPORT_ASSISTANT',
          enabled: true,
        }),
      ).resolves.toEqual(setting);

      expect(settingUpsert).toHaveBeenCalledWith({
        where: {
          storeId_key: {
            storeId: 'seller-store',
            key: 'AI_SUPPORT_ASSISTANT',
          },
        },
        create: {
          storeId: 'seller-store',
          key: 'AI_SUPPORT_ASSISTANT',
          enabled: true,
        },
        update: {
          enabled: true,
        },
      });
    });

    it('should reject an invalid bot setting key', async () => {
      await expect(
        service.updateSetting('seller-id', {
          key: 'INVALID_SETTING',
          enabled: true,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(settingUpsert).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list only reply configurations for the authenticated seller store', async () => {
      const configuration = {
        id: 'configuration-id',
        storeId: 'seller-store',
        productId: 'product-id',
        product: { id: 'product-id', name: 'CloudScale' },
        _count: { messages: 2 },
      };
      configurationFindMany.mockResolvedValue([configuration]);

      await expect(service.findAll('seller-id')).resolves.toEqual([
        {
          id: 'configuration-id',
          storeId: 'seller-store',
          productId: 'product-id',
          product: { id: 'product-id', name: 'CloudScale' },
          messageCount: 2,
        },
      ]);

      expect(configurationFindMany).toHaveBeenCalledWith({
        where: { storeId: 'seller-store' },
        include: {
          product: true,
          _count: {
            select: {
              messages: true,
            },
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });
    });
  });

  describe('findOne', () => {
    it('should find a reply configuration and map its nested follow-ups', async () => {
      configurationFindFirst.mockResolvedValue(createConfigurationRecord());

      const result = await service.findOne('seller-id', 'configuration-id');

      expect(result.messageCount).toBe(1);
      expect(result.messages[0].followUps).toEqual([
        {
          id: 'follow-up-id',
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
          nestedFollowUps: [
            {
              id: 'nested-follow-up-id',
              prompt: 'Where is the guide?',
              answer: 'Visit our website.',
              nestedFollowUps: [],
            },
          ],
        },
      ]);

      expect(configurationFindFirst).toHaveBeenCalledWith({
        where: {
          id: 'configuration-id',
          storeId: 'seller-store',
        },
        include: {
          product: true,
          messages: {
            orderBy: {
              position: 'asc',
            },
            include: {
              followUps: {
                where: {
                  parentFollowUpId: null,
                },
                orderBy: {
                  position: 'asc',
                },
                include: {
                  childFollowUps: {
                    orderBy: {
                      position: 'asc',
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should not return a reply configuration owned by another store', async () => {
      configurationFindFirst.mockResolvedValue(null);

      await expect(
        service.findOne('seller-id', 'another-seller-configuration'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(configurationFindFirst).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-configuration',
          storeId: 'seller-store',
        },
        include: expect.any(Object),
      });
    });
  });

  describe('findMessage', () => {
    it('should find a message within the authenticated seller store', async () => {
      messageFindFirst.mockResolvedValue({
        id: 'message-id',
        configurationId: 'configuration-id',
        position: 0,
        question: 'How can I begin?',
        answer: 'Create an account.',
        configuration: {
          product: { name: 'CloudScale' },
          messages: [{ id: 'message-id' }],
        },
        followUps: [
          {
            id: 'follow-up-id',
            prompt: 'Tell me more?',
            answer: 'Visit our guide.',
            childFollowUps: [],
          },
        ],
      });

      await expect(
        service.findMessage('seller-id', 'message-id'),
      ).resolves.toMatchObject({
        id: 'message-id',
        productName: 'CloudScale',
        messageNumber: 1,
        followUps: [
          {
            id: 'follow-up-id',
            prompt: 'Tell me more?',
            nestedFollowUps: [],
          },
        ],
      });

      expect(messageFindFirst).toHaveBeenCalledWith({
        where: {
          id: 'message-id',
          configuration: {
            is: { storeId: 'seller-store' },
          },
        },
        include: {
          configuration: {
            include: {
              product: true,
              messages: {
                orderBy: {
                  position: 'asc',
                },
                select: {
                  id: true,
                },
              },
            },
          },
          followUps: {
            where: {
              parentFollowUpId: null,
            },
            orderBy: {
              position: 'asc',
            },
            include: {
              childFollowUps: {
                orderBy: {
                  position: 'asc',
                },
              },
            },
          },
        },
      });
    });
  });

  describe('create', () => {
    it('should create a reply configuration with messages and nested follow-ups', async () => {
      configurationFindFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(createConfigurationRecord());
      productFindFirst.mockResolvedValue({ id: 'product-id' });
      configurationCreate.mockResolvedValue({ id: 'configuration-id' });
      messageCreate.mockResolvedValue({ id: 'message-id' });
      followUpCreate
        .mockResolvedValueOnce({ id: 'follow-up-id' })
        .mockResolvedValueOnce({ id: 'nested-follow-up-id' });

      const result = await service.create('seller-id', {
        productId: 'product-id',
        messages: [
          {
            question: ' How can I begin? ',
            answer: ' Create an account. ',
            followUps: [
              {
                prompt: ' Tell me more? ',
                answer: ' Visit our guide. ',
                nestedFollowUps: [
                  {
                    prompt: ' Where is the guide? ',
                    answer: ' Visit our website. ',
                  },
                ],
              },
            ],
          },
        ],
      });

      expect(result.id).toBe('configuration-id');
      expect(result.messageCount).toBe(1);
      expect(productFindFirst).toHaveBeenCalledWith({
        where: {
          id: 'product-id',
          storeId: 'seller-store',
        },
        select: {
          id: true,
        },
      });
      expect(configurationCreate).toHaveBeenCalledWith({
        data: {
          storeId: 'seller-store',
          productId: 'product-id',
        },
      });
      expect(messageCreate).toHaveBeenCalledWith({
        data: {
          configurationId: 'configuration-id',
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });
      expect(followUpCreate).toHaveBeenNthCalledWith(1, {
        data: {
          messageId: 'message-id',
          parentFollowUpId: null,
          position: 0,
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
        },
      });
      expect(followUpCreate).toHaveBeenNthCalledWith(2, {
        data: {
          messageId: 'message-id',
          parentFollowUpId: 'follow-up-id',
          position: 0,
          prompt: 'Where is the guide?',
          answer: 'Visit our website.',
        },
      });
    });

    it('should reject reply configuration creation without messages', async () => {
      await expect(
        service.create('seller-id', {
          productId: 'product-id',
          messages: [],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(productFindFirst).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    });

    it('should reject reply configuration creation for a product owned by another store', async () => {
      productFindFirst.mockResolvedValue(null);

      await expect(
        service.create('seller-id', {
          productId: 'another-seller-product',
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(configurationCreate).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    });

    it('should reject a second reply configuration for the same product', async () => {
      productFindFirst.mockResolvedValue({ id: 'product-id' });
      configurationFindFirst.mockResolvedValue({
        id: 'existing-configuration',
      });

      await expect(
        service.create('seller-id', {
          productId: 'product-id',
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transaction).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update messages and follow-ups within the authenticated seller store', async () => {
      configurationFindFirst
        .mockResolvedValueOnce({ id: 'configuration-id' })
        .mockResolvedValueOnce(createConfigurationRecord());
      messageFindMany.mockResolvedValue([{ id: 'message-id' }]);
      followUpFindMany.mockResolvedValue([
        { id: 'follow-up-id', parentFollowUpId: null },
      ]);

      const result = await service.update('seller-id', 'configuration-id', {
        messages: [
          {
            id: 'message-id',
            question: ' Updated question? ',
            answer: ' Updated answer. ',
            followUps: [
              {
                id: 'follow-up-id',
                prompt: ' Updated prompt? ',
                answer: ' Updated follow-up answer. ',
              },
            ],
          },
        ],
      });

      expect(result.id).toBe('configuration-id');
      expect(messageUpdate).toHaveBeenCalledWith({
        where: { id: 'message-id' },
        data: {
          position: 0,
          question: 'Updated question?',
          answer: 'Updated answer.',
        },
      });
      expect(followUpUpdate).toHaveBeenCalledWith({
        where: { id: 'follow-up-id' },
        data: {
          position: 0,
          prompt: 'Updated prompt?',
          answer: 'Updated follow-up answer.',
        },
      });
      expect(configurationUpdate).toHaveBeenCalledWith({
        where: { id: 'configuration-id' },
        data: {
          productId: undefined,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should create, reorder, and delete messages within the reply configuration', async () => {
      configurationFindFirst
        .mockResolvedValueOnce({ id: 'configuration-id' })
        .mockResolvedValueOnce(createConfigurationRecord());
      messageFindMany.mockResolvedValue([
        { id: 'message-id' },
        { id: 'removed-message-id' },
      ]);
      messageCreate.mockResolvedValue({ id: 'new-message-id' });
      followUpFindMany.mockResolvedValue([]);

      await service.update('seller-id', 'configuration-id', {
        messages: [
          {
            id: 'message-id',
            question: ' Updated question? ',
            answer: ' Updated answer. ',
            followUps: [],
          },
          {
            question: ' New question? ',
            answer: ' New answer. ',
            followUps: [],
          },
        ],
      });

      expect(messageUpdate).toHaveBeenCalledWith({
        where: { id: 'message-id' },
        data: {
          position: 0,
          question: 'Updated question?',
          answer: 'Updated answer.',
        },
      });
      expect(messageCreate).toHaveBeenCalledWith({
        data: {
          configurationId: 'configuration-id',
          position: 1,
          question: 'New question?',
          answer: 'New answer.',
        },
      });
      expect(messageDeleteMany).toHaveBeenCalledWith({
        where: {
          configurationId: 'configuration-id',
          id: {
            in: ['removed-message-id'],
          },
        },
      });
    });

    it('should create, update, and delete nested follow-ups within the same message', async () => {
      configurationFindFirst
        .mockResolvedValueOnce({ id: 'configuration-id' })
        .mockResolvedValueOnce(createConfigurationRecord());
      messageFindMany.mockResolvedValue([{ id: 'message-id' }]);
      followUpFindMany.mockResolvedValue([
        { id: 'follow-up-id', parentFollowUpId: null },
        {
          id: 'nested-follow-up-id',
          parentFollowUpId: 'follow-up-id',
        },
        {
          id: 'removed-nested-follow-up-id',
          parentFollowUpId: 'follow-up-id',
        },
        {
          id: 'removed-follow-up-id',
          parentFollowUpId: null,
        },
      ]);
      followUpCreate.mockResolvedValue({
        id: 'new-nested-follow-up-id',
      });

      await service.update('seller-id', 'configuration-id', {
        messages: [
          {
            id: 'message-id',
            question: 'Question?',
            answer: 'Answer.',
            followUps: [
              {
                id: 'follow-up-id',
                prompt: ' Updated follow-up? ',
                answer: ' Updated follow-up answer. ',
                nestedFollowUps: [
                  {
                    id: 'nested-follow-up-id',
                    prompt: ' Updated nested follow-up? ',
                    answer: ' Updated nested answer. ',
                  },
                  {
                    prompt: ' New nested follow-up? ',
                    answer: ' New nested answer. ',
                  },
                ],
              },
            ],
          },
        ],
      });

      expect(followUpUpdate).toHaveBeenNthCalledWith(1, {
        where: { id: 'follow-up-id' },
        data: {
          position: 0,
          prompt: 'Updated follow-up?',
          answer: 'Updated follow-up answer.',
        },
      });
      expect(followUpUpdate).toHaveBeenNthCalledWith(2, {
        where: { id: 'nested-follow-up-id' },
        data: {
          position: 0,
          prompt: 'Updated nested follow-up?',
          answer: 'Updated nested answer.',
        },
      });
      expect(followUpCreate).toHaveBeenCalledWith({
        data: {
          messageId: 'message-id',
          parentFollowUpId: 'follow-up-id',
          position: 1,
          prompt: 'New nested follow-up?',
          answer: 'New nested answer.',
        },
      });
      expect(followUpDeleteMany).toHaveBeenNthCalledWith(1, {
        where: {
          messageId: 'message-id',
          id: {
            in: ['removed-nested-follow-up-id'],
          },
        },
      });
      expect(followUpDeleteMany).toHaveBeenNthCalledWith(2, {
        where: {
          messageId: 'message-id',
          id: {
            in: ['removed-follow-up-id'],
          },
        },
      });
    });

    it('should reject a nested follow-up that belongs to another parent', async () => {
      configurationFindFirst.mockResolvedValueOnce({
        id: 'configuration-id',
      });
      messageFindMany.mockResolvedValue([{ id: 'message-id' }]);
      followUpFindMany.mockResolvedValue([
        { id: 'follow-up-id', parentFollowUpId: null },
        {
          id: 'foreign-follow-up-id',
          parentFollowUpId: 'another-parent-id',
        },
      ]);

      await expect(
        service.update('seller-id', 'configuration-id', {
          messages: [
            {
              id: 'message-id',
              question: 'Question?',
              answer: 'Answer.',
              followUps: [
                {
                  id: 'follow-up-id',
                  prompt: 'Follow-up?',
                  answer: 'Follow-up answer.',
                  nestedFollowUps: [
                    {
                      id: 'foreign-follow-up-id',
                      prompt: 'Foreign follow-up?',
                      answer: 'Foreign answer.',
                    },
                  ],
                },
              ],
            },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(followUpUpdate).toHaveBeenCalledTimes(1);
      expect(followUpUpdate).toHaveBeenCalledWith({
        where: { id: 'follow-up-id' },
        data: {
          position: 0,
          prompt: 'Follow-up?',
          answer: 'Follow-up answer.',
        },
      });
      expect(followUpCreate).not.toHaveBeenCalled();
      expect(configurationUpdate).not.toHaveBeenCalled();
    });

    it('should not update a reply configuration owned by another store', async () => {
      configurationFindFirst.mockResolvedValue(null);

      await expect(
        service.update('seller-id', 'another-seller-configuration', {
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(transaction).not.toHaveBeenCalled();
    });

    it('should reject a message that does not belong to the reply configuration', async () => {
      configurationFindFirst.mockResolvedValueOnce({ id: 'configuration-id' });
      messageFindMany.mockResolvedValue([]);

      await expect(
        service.update('seller-id', 'configuration-id', {
          messages: [
            {
              id: 'another-configuration-message',
              question: 'Question?',
              answer: 'Answer.',
            },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(messageUpdate).not.toHaveBeenCalled();
      expect(configurationUpdate).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete a reply configuration within the authenticated seller store', async () => {
      configurationDeleteMany.mockResolvedValue({ count: 1 });

      await expect(
        service.remove('seller-id', 'configuration-id'),
      ).resolves.toBe(true);

      expect(configurationDeleteMany).toHaveBeenCalledWith({
        where: {
          id: 'configuration-id',
          storeId: 'seller-store',
        },
      });
    });

    it('should not delete a reply configuration owned by another store', async () => {
      configurationDeleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.remove('seller-id', 'another-seller-configuration'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(configurationDeleteMany).toHaveBeenCalledWith({
        where: {
          id: 'another-seller-configuration',
          storeId: 'seller-store',
        },
      });
    });
  });
});
