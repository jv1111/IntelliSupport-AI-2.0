import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createBotReplyConfigurationFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { BotManagerService } from '../src/modules/bot-manager/bot-manager.service.js';

async function createMessage(
  configurationId: string,
  overrides: {
    position?: number;
    question?: string;
    answer?: string;
  } = {},
) {
  return prisma.botReplyMessage.create({
    data: {
      configurationId,
      position: overrides.position ?? 0,
      question: overrides.question ?? 'How can I begin?',
      answer: overrides.answer ?? 'Create an account.',
    },
  });
}

async function createFollowUp(
  messageId: string,
  overrides: {
    parentFollowUpId?: string | null;
    position?: number;
    prompt?: string;
    answer?: string;
  } = {},
) {
  return prisma.botReplyFollowUp.create({
    data: {
      messageId,
      parentFollowUpId: overrides.parentFollowUpId ?? null,
      position: overrides.position ?? 0,
      prompt: overrides.prompt ?? 'Tell me more?',
      answer: overrides.answer ?? 'Visit our guide.',
    },
  });
}

describe('BotManagerService', () => {
  const service = new BotManagerService(prisma);

  describe('findSettings', () => {
    it('should create and return the default settings for the authenticated store', async () => {
      const seller = await createBusinessFixture();

      const result = await service.findSettings(seller.id);

      expect(result.map((setting) => setting.key)).toEqual([
        'AI_SUPPORT_ASSISTANT',
        'INSTANT_CHAT_REPLY',
      ]);
      expect(result.every((setting) => !setting.enabled)).toBe(true);

      const savedSettings = await prisma.botSetting.findMany({
        where: { storeId: seller.store!.id },
      });

      expect(savedSettings).toHaveLength(2);

      await service.findSettings(seller.id);

      expect(
        await prisma.botSetting.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(2);
    });
  });

  describe('updateSetting', () => {
    it('should persist a bot setting within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();

      const result = await service.updateSetting(seller.id, {
        key: 'AI_SUPPORT_ASSISTANT',
        enabled: true,
      });

      expect(result).toMatchObject({
        storeId: seller.store!.id,
        key: 'AI_SUPPORT_ASSISTANT',
        enabled: true,
      });

      const savedSetting = await prisma.botSetting.findUnique({
        where: {
          storeId_key: {
            storeId: seller.store!.id,
            key: 'AI_SUPPORT_ASSISTANT',
          },
        },
      });

      expect(savedSetting?.enabled).toBe(true);

      await service.updateSetting(seller.id, {
        key: 'AI_SUPPORT_ASSISTANT',
        enabled: false,
      });

      expect(
        await prisma.botSetting.count({
          where: {
            storeId: seller.store!.id,
            key: 'AI_SUPPORT_ASSISTANT',
          },
        }),
      ).toBe(1);

      expect(
        await prisma.botSetting.findUnique({
          where: {
            storeId_key: {
              storeId: seller.store!.id,
              key: 'AI_SUPPORT_ASSISTANT',
            },
          },
        }),
      ).toMatchObject({ enabled: false });
    });

    it('should reject an invalid bot setting key', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.updateSetting(seller.id, {
          key: 'INVALID_SETTING',
          enabled: true,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.botSetting.count({
          where: { storeId: seller.store!.id },
        }),
      ).toBe(0);
    });
  });

  describe('findAll', () => {
    it('should list only reply configurations for the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const anotherProduct = await createProductFixture(
        anotherSeller.store!.id,
      );

      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const otherConfiguration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        anotherProduct.id,
      );

      await createMessage(configuration.id);
      await createMessage(configuration.id, {
        position: 1,
        question: 'How much does it cost?',
      });
      await createMessage(otherConfiguration.id);

      const result = await service.findAll(seller.id);

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: configuration.id,
        storeId: seller.store!.id,
        productId: product.id,
        product: {
          id: product.id,
          name: 'CloudScale',
          price: null,
        },
        messageCount: 2,
      });
    });
  });

  describe('findOne', () => {
    it('should find a reply configuration and map its nested follow-ups', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await createMessage(configuration.id);
      const followUp = await createFollowUp(message.id);
      const nestedFollowUp = await createFollowUp(message.id, {
        parentFollowUpId: followUp.id,
        prompt: 'Where is the guide?',
        answer: 'Visit our website.',
      });

      const result = await service.findOne(seller.id, configuration.id);

      expect(result.messageCount).toBe(1);
      expect(result.messages[0]).toMatchObject({
        id: message.id,
        question: 'How can I begin?',
        answer: 'Create an account.',
        followUps: [
          {
            id: followUp.id,
            prompt: 'Tell me more?',
            answer: 'Visit our guide.',
            nestedFollowUps: [
              {
                id: nestedFollowUp.id,
                prompt: 'Where is the guide?',
                answer: 'Visit our website.',
                nestedFollowUps: [],
              },
            ],
          },
        ],
      });
    });

    it('should not return a reply configuration owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        product.id,
      );

      await expect(
        service.findOne(seller.id, configuration.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findMessage', () => {
    it('should find a message and map its follow-ups within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const firstMessage = await createMessage(configuration.id);
      const secondMessage = await createMessage(configuration.id, {
        position: 1,
        question: 'How much does it cost?',
        answer: 'Contact our team.',
      });
      const followUp = await createFollowUp(firstMessage.id);

      const result = await service.findMessage(
        seller.id,
        firstMessage.id,
        product.id,
      );

      expect(result).toMatchObject({
        id: firstMessage.id,
        productName: 'CloudScale',
        messageNumber: 1,
        followUps: [
          {
            id: followUp.id,
            prompt: 'Tell me more?',
            answer: 'Visit our guide.',
            nestedFollowUps: [],
          },
        ],
      });

      const secondResult = await service.findMessage(
        seller.id,
        secondMessage.id,
      );

      expect(secondResult.messageNumber).toBe(2);
    });

    it('should reject a message outside the authenticated store or selected product', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();

      const product = await createProductFixture(seller.store!.id);
      const anotherProduct = await createProductFixture(seller.store!.id);
      const foreignProduct = await createProductFixture(
        anotherSeller.store!.id,
      );

      const configuration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        foreignProduct.id,
      );
      const foreignMessage = await createMessage(configuration.id);

      await expect(
        service.findMessage(seller.id, foreignMessage.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      const ownConfiguration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );
      const ownMessage = await createMessage(ownConfiguration.id);

      await expect(
        service.findMessage(seller.id, ownMessage.id, anotherProduct.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findFollowUp', () => {
    it('should retrieve a follow-up and map its nested follow-ups', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );
      const message = await createMessage(configuration.id);
      const followUp = await createFollowUp(message.id);
      const nestedFollowUp = await createFollowUp(message.id, {
        parentFollowUpId: followUp.id,
        prompt: 'Where is the guide?',
        answer: 'Visit our website.',
      });

      const result = await service.findFollowUp(
        seller.id,
        followUp.id,
        product.id,
      );

      expect(result).toEqual({
        id: followUp.id,
        prompt: 'Tell me more?',
        answer: 'Visit our guide.',
        nestedFollowUps: [
          {
            id: nestedFollowUp.id,
            prompt: 'Where is the guide?',
            answer: 'Visit our website.',
            nestedFollowUps: [],
          },
        ],
      });
    });

    it('should reject a follow-up outside the authenticated store or selected product', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        product.id,
      );
      const message = await createMessage(configuration.id);
      const followUp = await createFollowUp(message.id);

      await expect(
        service.findFollowUp(seller.id, followUp.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      const ownProduct = await createProductFixture(seller.store!.id);
      const ownConfiguration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        ownProduct.id,
      );
      const ownMessage = await createMessage(ownConfiguration.id);
      const ownFollowUp = await createFollowUp(ownMessage.id);

      await expect(
        service.findFollowUp(seller.id, ownFollowUp.id, product.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a reply configuration with messages and nested follow-ups', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const result = await service.create(seller.id, {
        productId: product.id,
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

      expect(result.productId).toBe(product.id);
      expect(result.messageCount).toBe(1);
      expect(result.messages[0]).toMatchObject({
        question: 'How can I begin?',
        answer: 'Create an account.',
        followUps: [
          {
            prompt: 'Tell me more?',
            answer: 'Visit our guide.',
            nestedFollowUps: [
              {
                prompt: 'Where is the guide?',
                answer: 'Visit our website.',
              },
            ],
          },
        ],
      });

      const savedConfiguration = await prisma.botReplyConfiguration.findUnique({
        where: { id: result.id },
        include: {
          messages: {
            include: {
              followUps: {
                orderBy: { position: 'asc' },
              },
            },
          },
        },
      });

      expect(savedConfiguration?.storeId).toBe(seller.store!.id);
      expect(savedConfiguration?.messages).toHaveLength(1);
      expect(savedConfiguration?.messages[0]?.question).toBe(
        'How can I begin?',
      );
      expect(savedConfiguration?.messages[0]?.followUps).toHaveLength(2);
    });

    it('should reject sample products when creating a reply configuration', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await prisma.product.update({
        where: { id: product.id },
        data: { isSample: true },
      });

      await expect(
        service.create(seller.id, {
          productId: product.id,
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.botReplyConfiguration.count()).toBe(0);
    });

    it('should reject reply configuration creation without messages', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.create(seller.id, {
          productId: product.id,
          messages: [],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.botReplyConfiguration.count()).toBe(0);
    });

    it('should reject reply configuration creation for a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.create(seller.id, {
          productId: product.id,
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.botReplyConfiguration.count()).toBe(0);
    });

    it('should reject a second reply configuration for the same product', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await createBotReplyConfigurationFixture(seller.store!.id, product.id);

      await expect(
        service.create(seller.id, {
          productId: product.id,
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.botReplyConfiguration.count()).toBe(1);
    });
  });

  describe('update', () => {
    it('should update, create, reorder, and delete messages and nested follow-ups', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await createMessage(configuration.id);
      const removedMessage = await createMessage(configuration.id, {
        position: 1,
        question: 'Removed question?',
      });

      const followUp = await createFollowUp(message.id);
      const retainedChild = await createFollowUp(message.id, {
        parentFollowUpId: followUp.id,
        prompt: 'Original nested prompt?',
      });
      const removedChild = await createFollowUp(message.id, {
        parentFollowUpId: followUp.id,
        position: 1,
        prompt: 'Removed nested prompt?',
      });
      const removedFollowUp = await createFollowUp(message.id, {
        position: 1,
        prompt: 'Removed follow-up?',
      });

      const result = await service.update(seller.id, configuration.id, {
        messages: [
          {
            id: message.id,
            question: ' Updated question? ',
            answer: ' Updated answer. ',
            followUps: [
              {
                id: followUp.id,
                prompt: ' Updated follow-up? ',
                answer: ' Updated follow-up answer. ',
                nestedFollowUps: [
                  {
                    id: retainedChild.id,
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
          {
            question: ' New question? ',
            answer: ' New answer. ',
          },
        ],
      });

      expect(result.messageCount).toBe(2);
      expect(result.messages.map((item) => item.position)).toEqual([0, 1]);

      const savedMessages = await prisma.botReplyMessage.findMany({
        where: { configurationId: configuration.id },
        orderBy: { position: 'asc' },
        include: {
          followUps: {
            where: { parentFollowUpId: null },
            orderBy: { position: 'asc' },
          },
        },
      });

      expect(savedMessages).toHaveLength(2);
      expect(savedMessages[0]).toMatchObject({
        id: message.id,
        question: 'Updated question?',
        answer: 'Updated answer.',
      });
      expect(savedMessages[1]).toMatchObject({
        question: 'New question?',
        answer: 'New answer.',
        position: 1,
      });

      expect(
        await prisma.botReplyMessage.findUnique({
          where: { id: removedMessage.id },
        }),
      ).toBeNull();

      expect(savedMessages[0]?.followUps).toHaveLength(1);
      expect(savedMessages[0]?.followUps[0]).toMatchObject({
        id: followUp.id,
        prompt: 'Updated follow-up?',
        answer: 'Updated follow-up answer.',
      });

      const nestedFollowUps = await prisma.botReplyFollowUp.findMany({
        where: { messageId: message.id, parentFollowUpId: followUp.id },
        orderBy: { position: 'asc' },
      });

      expect(nestedFollowUps).toHaveLength(2);
      expect(nestedFollowUps[0]).toMatchObject({
        id: retainedChild.id,
        prompt: 'Updated nested follow-up?',
        answer: 'Updated nested answer.',
      });
      expect(nestedFollowUps[1]).toMatchObject({
        prompt: 'New nested follow-up?',
        answer: 'New nested answer.',
        position: 1,
      });

      expect(
        await prisma.botReplyFollowUp.findUnique({
          where: { id: removedChild.id },
        }),
      ).toBeNull();

      expect(
        await prisma.botReplyFollowUp.findUnique({
          where: { id: removedFollowUp.id },
        }),
      ).toBeNull();
    });

    it('should roll back changes when a nested follow-up belongs to another parent', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await createMessage(configuration.id);
      const firstParent = await createFollowUp(message.id, {
        prompt: 'First parent?',
      });
      const secondParent = await createFollowUp(message.id, {
        position: 1,
        prompt: 'Second parent?',
      });
      const childOfSecondParent = await createFollowUp(message.id, {
        parentFollowUpId: secondParent.id,
        prompt: 'Child of second parent?',
      });

      await expect(
        service.update(seller.id, configuration.id, {
          messages: [
            {
              id: message.id,
              question: 'Changed question?',
              answer: 'Changed answer.',
              followUps: [
                {
                  id: firstParent.id,
                  prompt: 'Changed first parent?',
                  answer: 'Changed parent answer.',
                  nestedFollowUps: [
                    {
                      id: childOfSecondParent.id,
                      prompt: 'Invalid child?',
                      answer: 'Invalid answer.',
                    },
                  ],
                },
              ],
            },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedMessage = await prisma.botReplyMessage.findUnique({
        where: { id: message.id },
      });
      const savedParent = await prisma.botReplyFollowUp.findUnique({
        where: { id: firstParent.id },
      });

      expect(savedMessage?.question).toBe('How can I begin?');
      expect(savedMessage?.answer).toBe('Create an account.');
      expect(savedParent?.prompt).toBe('First parent?');
    });

    it('should not update a reply configuration owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        product.id,
      );

      await expect(
        service.update(seller.id, configuration.id, {
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should reject updates to sample reply configurations', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      await prisma.botReplyConfiguration.update({
        where: { id: configuration.id },
        data: { isSample: true },
      });

      await expect(
        service.update(seller.id, configuration.id, {
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.botReplyMessage.count()).toBe(0);
    });

    it('should reject a message that does not belong to the reply configuration', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const anotherConfiguration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        await createProductFixture(seller.store!.id).then((item) => item.id),
      );
      const foreignMessage = await createMessage(anotherConfiguration.id);

      await expect(
        service.update(seller.id, configuration.id, {
          messages: [
            {
              id: foreignMessage.id,
              question: 'Question?',
              answer: 'Answer.',
            },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.botReplyMessage.findUnique({
          where: { id: foreignMessage.id },
        }),
      ).toMatchObject({ question: 'How can I begin?' });
    });

    it('should update a configuration to another product in the same store', async () => {
      const seller = await createBusinessFixture();
      const firstProduct = await createProductFixture(seller.store!.id);
      const secondProduct = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        firstProduct.id,
      );
      const message = await createMessage(configuration.id);

      const result = await service.update(seller.id, configuration.id, {
        productId: secondProduct.id,
        messages: [
          {
            id: message.id,
            question: 'Updated question?',
            answer: 'Updated answer.',
          },
        ],
      });

      expect(result.productId).toBe(secondProduct.id);

      const savedConfiguration = await prisma.botReplyConfiguration.findUnique({
        where: { id: configuration.id },
      });

      expect(savedConfiguration?.productId).toBe(secondProduct.id);
    });

    it('should reject a product that already has another reply configuration', async () => {
      const seller = await createBusinessFixture();
      const firstProduct = await createProductFixture(seller.store!.id);
      const secondProduct = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        firstProduct.id,
      );

      await createBotReplyConfigurationFixture(
        seller.store!.id,
        secondProduct.id,
      );

      await expect(
        service.update(seller.id, configuration.id, {
          productId: secondProduct.id,
          messages: [{ question: 'Question?', answer: 'Answer.' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedConfiguration = await prisma.botReplyConfiguration.findUnique({
        where: { id: configuration.id },
      });

      expect(savedConfiguration?.productId).toBe(firstProduct.id);
    });
  });

  describe('remove', () => {
    it('should delete a reply configuration within the authenticated seller store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );
      const message = await createMessage(configuration.id);
      const followUp = await createFollowUp(message.id);

      await expect(service.remove(seller.id, configuration.id)).resolves.toBe(
        true,
      );

      expect(
        await prisma.botReplyConfiguration.findUnique({
          where: { id: configuration.id },
        }),
      ).toBeNull();

      expect(
        await prisma.botReplyMessage.findUnique({
          where: { id: message.id },
        }),
      ).toBeNull();

      expect(
        await prisma.botReplyFollowUp.findUnique({
          where: { id: followUp.id },
        }),
      ).toBeNull();
    });

    it('should reject deletion of sample reply configurations', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      await prisma.botReplyConfiguration.update({
        where: { id: configuration.id },
        data: { isSample: true },
      });

      await expect(
        service.remove(seller.id, configuration.id),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.botReplyConfiguration.findUnique({
          where: { id: configuration.id },
        }),
      ).not.toBeNull();
    });

    it('should not delete a reply configuration owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        anotherSeller.store!.id,
        product.id,
      );

      await expect(
        service.remove(seller.id, configuration.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.botReplyConfiguration.findUnique({
          where: { id: configuration.id },
        }),
      ).not.toBeNull();
    });
  });

  describe('findForProduct', () => {
    it('should return the reply configuration for a product in the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );
      await createMessage(configuration.id);

      const result = await service.findForProduct(seller.id, product.id);

      expect(result).toMatchObject({
        id: configuration.id,
        storeId: seller.store!.id,
        productId: product.id,
        messageCount: 1,
      });
    });

    it('should return null when a product has no reply configuration', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.findForProduct(seller.id, product.id),
      ).resolves.toBeNull();
    });
  });
});
