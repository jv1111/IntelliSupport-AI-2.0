import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createBotReplyConfigurationFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { BotManagerService } from '../src/modules/bot-manager/bot-manager.service.js';
import { ConversationsService } from '../src/modules/conversations/conversations.service.js';
import { GeminiService } from '../src/modules/gemini/gemini.service.js';
import { KnowledgeService } from '../src/modules/knowledge/knowledge.service.js';
import { ProductsService } from '../src/modules/products/products.service.js';
import { PlaygroundMessageSource } from '../src/modules/playground/dto/playground-message.input.js';
import { PlaygroundService } from '../src/modules/playground/playground.service.js';

describe('PlaygroundService', () => {
  const productsService = new ProductsService(prisma);
  const botManagerService = new BotManagerService(prisma);
  const conversationsService = new ConversationsService(prisma);

  const geminiService = new GeminiService();
  const knowledgeService = new KnowledgeService(prisma);

  const service = new PlaygroundService(
    productsService,
    botManagerService,
    conversationsService,
    geminiService,
    knowledgeService,
  );

  async function enableInstantChatReply(storeId: string): Promise<void> {
    await prisma.botSetting.upsert({
      where: {
        storeId_key: {
          storeId,
          key: 'INSTANT_CHAT_REPLY',
        },
      },
      create: {
        storeId,
        key: 'INSTANT_CHAT_REPLY',
        enabled: true,
      },
      update: {
        enabled: true,
      },
    });
  }

  describe('getProductContext', () => {
    it('should return selectable messages and create a greeting conversation', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const firstMessage = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const secondMessage = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 1,
          question: 'How much does it cost?',
          answer: 'Contact our team.',
        },
      });

      const result = await service.getProductContext(seller.id, product.id);

      expect(result.product).toMatchObject({
        id: product.id,
        name: 'CloudScale',
      });

      expect(result.botMessages).toEqual([
        {
          id: firstMessage.id,
          question: 'How can I begin?',
          type: 'message',
        },
        {
          id: secondMessage.id,
          question: 'How much does it cost?',
          type: 'message',
        },
      ]);

      expect(result.conversation).toMatchObject({
        storeId: seller.store!.id,
        productId: product.id,
        playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        subject: 'CloudScale inquiry',
      });

      expect(result.conversation.messages).toHaveLength(1);
      expect(result.conversation.messages?.[0]).toMatchObject({
        content:
          'Hi there! Thanks for your interest in CloudScale. What would you like to know?',
      });

      const savedConversation = await prisma.conversation.findUnique({
        where: {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
        include: { messages: true },
      });

      expect(savedConversation?.id).toBe(result.conversation.id);
      expect(savedConversation?.messages).toHaveLength(1);
    });

    it('should not expose selectable messages when Instant Chat Reply is disabled', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const result = await service.getProductContext(seller.id, product.id);

      expect(result.botMessages).toEqual([]);
      expect(result.conversation.messages).toHaveLength(1);
    });

    it('should return an empty question list when no configuration exists', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const result = await service.getProductContext(seller.id, product.id);

      expect(result.botMessages).toEqual([]);
      expect(result.conversation.messages).toHaveLength(1);
      expect(result.conversation.messages?.[0]?.content).toContain(
        'Thanks for your interest in CloudScale.',
      );
    });

    it('should not expose a product owned by another store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);

      await expect(
        service.getProductContext(seller.id, product.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.conversation.count()).toBe(0);
    });
  });

  describe('sendMessage', () => {
    it('should return a message answer and its immediate follow-ups', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const followUp = await prisma.botReplyFollowUp.create({
        data: {
          messageId: message.id,
          position: 0,
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
        },
      });

      const result = await service.sendMessage(seller.id, {
        productId: product.id,
        source: PlaygroundMessageSource.BOT_MANAGER,
        messageId: message.id,
      });

      expect(result).toEqual({
        question: 'How can I begin?',
        answer: 'Create an account.',
        source: PlaygroundMessageSource.BOT_MANAGER,
        conversationId: expect.any(String),
        nextFollowUps: [
          {
            id: followUp.id,
            prompt: 'Tell me more?',
          },
        ],
      });

      const conversation = await prisma.conversation.findUnique({
        where: {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
        include: {
          messages: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      });

      expect(conversation?.id).toBe(result.conversationId);
      expect(conversation?.messages).toHaveLength(3);
      expect(conversation?.messages[0]?.content).toContain(
        'Thanks for your interest in CloudScale.',
      );
      expect(conversation?.messages[1]).toMatchObject({
        senderType: 'CUSTOMER',
        content: 'How can I begin?',
      });
      expect(conversation?.messages[2]).toMatchObject({
        senderType: 'BOT',
        content: 'Create an account.',
        metadata: {
          source: 'BOT_MANAGER',
          messageId: message.id,
        },
      });

      const refreshedContext = await service.getProductContext(
        seller.id,
        product.id,
      );

      expect(refreshedContext.botMessages).toEqual([
        {
          id: followUp.id,
          question: 'Tell me more?',
          type: 'followUp',
        },
      ]);
    });

    it('should restore selectable follow-ups from existing conversations without metadata', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const followUp = await prisma.botReplyFollowUp.create({
        data: {
          messageId: message.id,
          position: 0,
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
        },
      });

      const context = await service.getProductContext(seller.id, product.id);
      const questionCreatedAt = new Date(Date.now() + 1000);
      const answerCreatedAt = new Date(questionCreatedAt.getTime() + 1);

      await prisma.conversationMessage.createMany({
        data: [
          {
            conversationId: context.conversation.id,
            senderType: 'CUSTOMER',
            messageType: 'TEXT',
            content: message.question,
            createdAt: questionCreatedAt,
          },
          {
            conversationId: context.conversation.id,
            senderType: 'BOT',
            messageType: 'TEXT',
            content: message.answer,
            createdAt: answerCreatedAt,
          },
        ],
      });

      await prisma.conversation.update({
        where: { id: context.conversation.id },
        data: { lastMessageAt: answerCreatedAt },
      });

      const refreshedContext = await service.getProductContext(
        seller.id,
        product.id,
      );

      expect(refreshedContext.botMessages).toEqual([
        {
          id: followUp.id,
          question: 'Tell me more?',
          type: 'followUp',
        },
      ]);
    });

    it('should return a follow-up answer and its immediate nested follow-ups', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const followUp = await prisma.botReplyFollowUp.create({
        data: {
          messageId: message.id,
          position: 0,
          prompt: 'Tell me more?',
          answer: 'Visit our guide.',
        },
      });

      const nestedFollowUp = await prisma.botReplyFollowUp.create({
        data: {
          messageId: message.id,
          parentFollowUpId: followUp.id,
          position: 0,
          prompt: 'Where is the guide?',
          answer: 'Visit our website.',
        },
      });

      const context = await service.getProductContext(seller.id, product.id);

      const result = await service.sendMessage(seller.id, {
        productId: product.id,
        source: PlaygroundMessageSource.BOT_MANAGER,
        followUpId: followUp.id,
        conversationId: context.conversation.id,
      });

      expect(result).toEqual({
        question: 'Tell me more?',
        answer: 'Visit our guide.',
        source: PlaygroundMessageSource.BOT_MANAGER,
        conversationId: context.conversation.id,
        nextFollowUps: [
          {
            id: nestedFollowUp.id,
            prompt: 'Where is the guide?',
          },
        ],
      });

      const savedMessages = await prisma.conversationMessage.findMany({
        where: { conversationId: context.conversation.id },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });

      expect(savedMessages).toHaveLength(3);
      expect(savedMessages[1]?.content).toBe('Tell me more?');
      expect(savedMessages[2]?.content).toBe('Visit our guide.');

      const refreshedContext = await service.getProductContext(
        seller.id,
        product.id,
      );

      expect(refreshedContext.botMessages).toEqual([
        {
          id: nestedFollowUp.id,
          question: 'Where is the guide?',
          type: 'followUp',
        },
      ]);
    });

    it('should return an empty next follow-up list when there are no more choices', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      const followUp = await prisma.botReplyFollowUp.create({
        data: {
          messageId: message.id,
          position: 0,
          prompt: 'Tell me more?',
          answer: 'That is all the information available.',
        },
      });

      const result = await service.sendMessage(seller.id, {
        productId: product.id,
        source: PlaygroundMessageSource.BOT_MANAGER,
        followUpId: followUp.id,
      });

      expect(result.answer).toBe('That is all the information available.');
      expect(result.nextFollowUps).toEqual([]);
    });

    it('should reject sending a Bot Manager reply when Instant Chat Reply is disabled', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        product.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      await expect(
        service.sendMessage(seller.id, {
          productId: product.id,
          source: PlaygroundMessageSource.BOT_MANAGER,
          messageId: message.id,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });

    it('should reject requests that provide both message IDs', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.sendMessage(seller.id, {
          productId: product.id,
          source: PlaygroundMessageSource.BOT_MANAGER,
          messageId: 'message-id',
          followUpId: 'follow-up-id',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });

    it('should reject requests without a selected message ID', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.sendMessage(seller.id, {
          productId: product.id,
          source: PlaygroundMessageSource.BOT_MANAGER,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });

    it('should reject unsupported message sources', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.sendMessage(seller.id, {
          productId: product.id,
          source: 'CUSTOM' as PlaygroundMessageSource,
          messageId: 'message-id',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });

    it('should reject a message from another product', async () => {
      const seller = await createBusinessFixture();
      await enableInstantChatReply(seller.store!.id);
      const product = await createProductFixture(seller.store!.id);
      const anotherProduct = await createProductFixture(seller.store!.id);
      const configuration = await createBotReplyConfigurationFixture(
        seller.store!.id,
        anotherProduct.id,
      );

      const message = await prisma.botReplyMessage.create({
        data: {
          configurationId: configuration.id,
          position: 0,
          question: 'How can I begin?',
          answer: 'Create an account.',
        },
      });

      await expect(
        service.sendMessage(seller.id, {
          productId: product.id,
          source: PlaygroundMessageSource.BOT_MANAGER,
          messageId: message.id,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(await prisma.conversation.count()).toBe(0);
    });
  });
});
