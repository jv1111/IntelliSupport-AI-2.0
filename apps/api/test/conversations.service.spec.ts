import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  ConversationMessageType,
  ConversationSenderType,
  ConversationStatus,
} from '../src/generated/prisma/enums.js';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import {
  createBusinessFixture,
  createConversationFixture,
  createProductFixture,
} from './infrastructure/test-fixtures.js';
import { ConversationsService } from '../src/modules/conversations/conversations.service.js';

async function createMessage(
  conversationId: string,
  senderType: ConversationSenderType,
  content: string,
  createdAt = new Date(),
) {
  return prisma.conversationMessage.create({
    data: {
      conversationId,
      senderType,
      messageType: ConversationMessageType.TEXT,
      content,
      createdAt,
    },
  });
}

describe('ConversationsService', () => {
  const service = new ConversationsService(prisma);

  describe('findAll', () => {
    it('should return only customer conversations from the authenticated store and selected status', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      const openConversation = await createConversationFixture(
        seller.store!.id,
      );
      const resolvedConversation = await createConversationFixture(
        seller.store!.id,
      );
      const playgroundConversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
      );

      await createConversationFixture(anotherSeller.store!.id);

      await prisma.conversation.update({
        where: { id: resolvedConversation.id },
        data: { status: ConversationStatus.RESOLVED },
      });

      const result = await service.findAll(seller.id, ConversationStatus.OPEN);

      expect(result.map((conversation) => conversation.id)).toEqual([
        openConversation.id,
      ]);

      expect(
        result.some(
          (conversation) => conversation.id === playgroundConversation.id,
        ),
      ).toBe(false);
    });

    it('should return all customer conversations when no status is specified', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      const openConversation = await createConversationFixture(
        seller.store!.id,
      );
      const resolvedConversation = await createConversationFixture(
        seller.store!.id,
      );

      await prisma.conversation.update({
        where: { id: resolvedConversation.id },
        data: { status: ConversationStatus.RESOLVED },
      });

      await createConversationFixture(seller.store!.id, product.id, {
        playgroundKey: `playground:${seller.store!.id}:${product.id}`,
      });

      const result = await service.findAll(seller.id);
      const resultIds = result.map((conversation) => conversation.id);

      expect(resultIds).toContain(openConversation.id);
      expect(resultIds).toContain(resolvedConversation.id);
      expect(result).toHaveLength(2);
    });
  });

  describe('findOne', () => {
    it('should find a customer conversation and its messages in chronological order', async () => {
      const seller = await createBusinessFixture();
      const conversation = await createConversationFixture(seller.store!.id);

      const firstMessage = await createMessage(
        conversation.id,
        ConversationSenderType.CUSTOMER,
        'Hello',
        new Date('2026-12-15T10:00:00.000Z'),
      );

      const secondMessage = await createMessage(
        conversation.id,
        ConversationSenderType.AGENT,
        'Welcome',
        new Date('2026-12-15T10:01:00.000Z'),
      );

      const result = await service.findOne(seller.id, conversation.id);

      expect(result.id).toBe(conversation.id);
      expect(result.messages.map((message) => message.id)).toEqual([
        firstMessage.id,
        secondMessage.id,
      ]);
    });

    it('should reject conversations outside the authenticated store', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const conversation = await createConversationFixture(
        anotherSeller.store!.id,
      );

      await expect(
        service.findOne(seller.id, conversation.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should not return playground conversations', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const conversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
      );

      await expect(
        service.findOne(seller.id, conversation.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('should update the status of a customer conversation', async () => {
      const seller = await createBusinessFixture();
      const conversation = await createConversationFixture(seller.store!.id);

      const result = await service.updateStatus(
        seller.id,
        conversation.id,
        ConversationStatus.RESOLVED,
      );

      expect(result.status).toBe(ConversationStatus.RESOLVED);

      const savedConversation = await prisma.conversation.findUnique({
        where: { id: conversation.id },
      });

      expect(savedConversation?.status).toBe(ConversationStatus.RESOLVED);
    });

    it('should reject conversations that cannot be updated', async () => {
      const seller = await createBusinessFixture();

      await expect(
        service.updateStatus(
          seller.id,
          'missing-conversation',
          ConversationStatus.CLOSED,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should not update playground conversation status', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const conversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
      );

      await expect(
        service.updateStatus(
          seller.id,
          conversation.id,
          ConversationStatus.RESOLVED,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      const savedConversation = await prisma.conversation.findUnique({
        where: { id: conversation.id },
      });

      expect(savedConversation?.status).toBe(ConversationStatus.OPEN);
    });
  });

  describe('sendAgentMessage', () => {
    it('should persist an agent message and update the conversation timestamp', async () => {
      const seller = await createBusinessFixture();
      const conversation = await createConversationFixture(seller.store!.id);

      const result = await service.sendAgentMessage(
        seller.id,
        conversation.id,
        '  Thank you for contacting us.  ',
      );

      expect(result.id).toBe(conversation.id);
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0]).toMatchObject({
        conversationId: conversation.id,
        senderType: ConversationSenderType.AGENT,
        messageType: ConversationMessageType.TEXT,
        content: 'Thank you for contacting us.',
      });

      const savedConversation = await prisma.conversation.findUnique({
        where: { id: conversation.id },
      });

      expect(savedConversation?.lastMessageAt).toEqual(
        result.messages[0]!.createdAt,
      );
    });

    it('should prevent sending agent messages to playground conversations', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const conversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        {
          playgroundKey: `playground:${seller.store!.id}:${product.id}`,
        },
      );

      await expect(
        service.sendAgentMessage(seller.id, conversation.id, 'Hello'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.conversationMessage.count({
          where: { conversationId: conversation.id },
        }),
      ).toBe(0);
    });

    it('should reject empty message content', async () => {
      const seller = await createBusinessFixture();
      const conversation = await createConversationFixture(seller.store!.id);

      await expect(
        service.sendAgentMessage(seller.id, conversation.id, '  '),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.conversationMessage.count({
          where: { conversationId: conversation.id },
        }),
      ).toBe(0);
    });
  });

  describe('getOrCreatePlaygroundConversation', () => {
    it('should create one playground conversation with a greeting', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id, {
        name: 'CloudScale',
      });

      const result = await service.getOrCreatePlaygroundConversation(
        seller.id,
        product.id,
        ' CloudScale ',
        ' Welcome! ',
      );

      expect(result.storeId).toBe(seller.store!.id);
      expect(result.productId).toBe(product.id);
      expect(result.playgroundKey).toBe(
        `playground:${seller.store!.id}:${product.id}`,
      );
      expect(result.subject).toBe('CloudScale inquiry');
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0]).toMatchObject({
        senderType: ConversationSenderType.BOT,
        messageType: ConversationMessageType.TEXT,
        content: 'Welcome!',
      });

      const secondResult = await service.getOrCreatePlaygroundConversation(
        seller.id,
        product.id,
        'CloudScale',
        'A different greeting',
      );

      expect(secondResult.id).toBe(result.id);
      expect(secondResult.messages).toHaveLength(1);

      expect(
        await prisma.conversation.count({
          where: {
            playgroundKey: `playground:${seller.store!.id}:${product.id}`,
          },
        }),
      ).toBe(1);
    });

    it('should reject an empty greeting', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.getOrCreatePlaygroundConversation(
          seller.id,
          product.id,
          'CloudScale',
          '  ',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });
  });

  describe('savePlaygroundExchange', () => {
    it('should save an exchange to the selected playground conversation', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const playgroundKey = `playground:${seller.store!.id}:${product.id}`;
      const conversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        { playgroundKey },
      );

      const initialTimestamp = new Date('2020-01-01T10:00:00.000Z');

      await createMessage(
        conversation.id,
        ConversationSenderType.BOT,
        'Welcome!',
        initialTimestamp,
      );

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: initialTimestamp },
      });

      const result = await service.savePlaygroundExchange(
        seller.id,
        product.id,
        conversation.id,
        'CloudScale',
        'Welcome!',
        ' How does it work? ',
        ' It manages hosting. ',
      );

      expect(result).toBe(conversation.id);

      const savedMessages = await prisma.conversationMessage.findMany({
        where: { conversationId: conversation.id },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });

      expect(savedMessages).toHaveLength(3);
      expect(savedMessages[1]).toMatchObject({
        senderType: ConversationSenderType.CUSTOMER,
        messageType: ConversationMessageType.TEXT,
        content: 'How does it work?',
      });
      expect(savedMessages[2]).toMatchObject({
        senderType: ConversationSenderType.BOT,
        messageType: ConversationMessageType.TEXT,
        content: 'It manages hosting.',
      });

      expect(savedMessages[1]!.createdAt.getTime()).toBeGreaterThan(
        initialTimestamp.getTime(),
      );
      expect(savedMessages[2]!.createdAt.getTime()).toBe(
        savedMessages[1]!.createdAt.getTime() + 1,
      );

      const savedConversation = await prisma.conversation.findUnique({
        where: { id: conversation.id },
      });

      expect(savedConversation?.lastMessageAt).toEqual(
        savedMessages[2]!.createdAt,
      );
    });

    it('should create a playground conversation atomically when no conversation ID is provided', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      const result = await service.savePlaygroundExchange(
        seller.id,
        product.id,
        null,
        'CloudScale',
        'Welcome!',
        'How does it work?',
        'It manages hosting.',
      );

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

      expect(result).toBe(conversation?.id);
      expect(conversation?.messages).toHaveLength(3);
      expect(conversation?.messages[0]).toMatchObject({
        senderType: ConversationSenderType.BOT,
        content: 'Welcome!',
      });
      expect(conversation?.messages[1]).toMatchObject({
        senderType: ConversationSenderType.CUSTOMER,
        content: 'How does it work?',
      });
      expect(conversation?.messages[2]).toMatchObject({
        senderType: ConversationSenderType.BOT,
        content: 'It manages hosting.',
      });
    });

    it('should serialize concurrent exchanges for the same playground conversation', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);
      const playgroundKey = `playground:${seller.store!.id}:${product.id}`;
      const conversation = await createConversationFixture(
        seller.store!.id,
        product.id,
        { playgroundKey },
      );

      await Promise.all([
        service.savePlaygroundExchange(
          seller.id,
          product.id,
          conversation.id,
          'CloudScale',
          'Welcome!',
          'Question one?',
          'Answer one.',
        ),
        service.savePlaygroundExchange(
          seller.id,
          product.id,
          conversation.id,
          'CloudScale',
          'Welcome!',
          'Question two?',
          'Answer two.',
        ),
      ]);

      const messages = await prisma.conversationMessage.findMany({
        where: {
          conversationId: conversation.id,
          senderType: {
            in: [ConversationSenderType.CUSTOMER, ConversationSenderType.BOT],
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });

      expect(messages).toHaveLength(4);

      expect(messages[0]!.senderType).toBe(ConversationSenderType.CUSTOMER);
      expect(messages[1]!.senderType).toBe(ConversationSenderType.BOT);
      expect(messages[2]!.senderType).toBe(ConversationSenderType.CUSTOMER);
      expect(messages[3]!.senderType).toBe(ConversationSenderType.BOT);

      expect(messages[0]!.content).toBe('Question one?');
      expect(messages[1]!.content).toBe('Answer one.');
      expect(messages[2]!.content).toBe('Question two?');
      expect(messages[3]!.content).toBe('Answer two.');

      for (let index = 1; index < messages.length; index += 1) {
        expect(messages[index]!.createdAt.getTime()).toBeGreaterThan(
          messages[index - 1]!.createdAt.getTime(),
        );
      }
    });

    it('should reject a conversation that does not belong to the selected playground', async () => {
      const seller = await createBusinessFixture();
      const anotherSeller = await createBusinessFixture();
      const product = await createProductFixture(anotherSeller.store!.id);
      const conversation = await createConversationFixture(
        anotherSeller.store!.id,
        product.id,
        {
          playgroundKey: `playground:${anotherSeller.store!.id}:${product.id}`,
        },
      );

      await expect(
        service.savePlaygroundExchange(
          seller.id,
          product.id,
          conversation.id,
          'CloudScale',
          'Welcome!',
          'Question?',
          'Answer.',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(
        await prisma.conversationMessage.count({
          where: { conversationId: conversation.id },
        }),
      ).toBe(0);
    });

    it('should reject exchanges with empty messages', async () => {
      const seller = await createBusinessFixture();
      const product = await createProductFixture(seller.store!.id);

      await expect(
        service.savePlaygroundExchange(
          seller.id,
          product.id,
          null,
          'CloudScale',
          'Welcome!',
          '  ',
          'Answer.',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.conversation.count()).toBe(0);
    });
  });

  describe('getStoreId', () => {
    it('should reject businesses without a store', async () => {
      const seller = await prisma.userBusiness.create({
        data: {
          username: 'seller-without-store',
          passwordHash: 'test-password-hash',
        },
      });

      await expect(service.findAll(seller.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(await prisma.conversation.count()).toBe(0);
    });
  });
});
