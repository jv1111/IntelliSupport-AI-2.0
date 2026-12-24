import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ConversationMessageType,
  ConversationSenderType,
  type ConversationStatus,
} from '../../generated/prisma/enums.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ConversationModel } from './models/conversation.model.js';

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    userBusinessId: string,
    status?: ConversationStatus,
  ): Promise<ConversationModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    return this.prisma.conversation.findMany({
      where: {
        storeId,
        playgroundKey: null,
        ...(status ? { status } : {}),
      },
      include: {
        messages: {
          take: 1,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        },
      },
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
    });
  }

  async findOne(
    userBusinessId: string,
    id: string,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id,
        storeId,
        playgroundKey: null,
      },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async findGeneralConversations(
    userBusinessId: string,
  ): Promise<ConversationModel[]> {
    const storeId = await this.getStoreId(userBusinessId);

    return this.prisma.conversation.findMany({
      where: {
        storeId,
        playgroundKey: null,
        generalChatKey: { not: null },
      },
      include: {
        messages: {
          take: 1,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        },
      },
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });
  }

  async findGeneralConversation(
    userBusinessId: string,
    id: string,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id,
        storeId,
        playgroundKey: null,
        generalChatKey: { not: null },
      },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async findClientConversations(
    userClientId: string,
    storeSlug: string,
  ): Promise<ConversationModel[]> {
    const store = await this.findStoreBySlugOrName(storeSlug);

    return this.prisma.conversation.findMany({
      where: {
        storeId: store.id,
        userClientId,
        playgroundKey: null,
      },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });
  }

  async getOrCreateClientGeneralConversation(
    userClientId: string,
    username: string,
    storeSlug: string,
  ): Promise<ConversationModel> {
    const store = await this.findStoreBySlugOrName(storeSlug);

    const generalChatKey = `general:${store.id}:${userClientId}`;

    return this.prisma.conversation.upsert({
      where: {
        generalChatKey,
      },
      create: {
        storeId: store.id,
        userClientId,
        generalChatKey,
        customerName: username,
        subject: 'General Chat',
      },
      update: {
        customerName: username,
      },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });
  }

  async sendClientGeneralMessage(
    userClientId: string,
    id: string,
    content: string,
  ): Promise<ConversationModel> {
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id,
          userClientId,
          playgroundKey: null,
          generalChatKey: { not: null },
        },
        select: {
          id: true,
          lastMessageAt: true,
          generalChatKey: true,
        },
      });

      if (!conversation || !conversation.generalChatKey) {
        throw new NotFoundException('Conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "user_client_id" = ${userClientId}
          AND "general_chat_key" = ${conversation.generalChatKey}
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      return this.sendGeneralMessage(
        tx,
        conversation.id,
        ConversationSenderType.CUSTOMER,
        normalizedContent,
        lockedConversation.lastMessageAt,
      );
    });
  }

  async sendClientInquiryMessage(
    userClientId: string,
    username: string | null,
    productId: string,
    conversationId: string | null,
    content: string,
  ): Promise<ConversationModel> {
    const normalizedContent = content.trim();
    const normalizedProductId = productId.trim();
    const normalizedConversationId = conversationId?.trim() || null;

    if (!normalizedContent || !normalizedProductId) {
      throw new BadRequestException('Product and message content are required');
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: {
          id: normalizedProductId,
        },
        select: {
          id: true,
          name: true,
          storeId: true,
        },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const conversation = normalizedConversationId
        ? await tx.conversation.findFirst({
            where: {
              id: normalizedConversationId,
              storeId: product.storeId,
              productId: product.id,
              userClientId,
              playgroundKey: null,
              generalChatKey: null,
            },
            select: {
              id: true,
              lastMessageAt: true,
            },
          })
        : await tx.conversation.create({
            data: {
              storeId: product.storeId,
              productId: product.id,
              userClientId,
              customerName: username,
              subject: product.name,
            },
            select: {
              id: true,
              lastMessageAt: true,
            },
          });

      if (!conversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "store_id" = ${product.storeId}
          AND "user_client_id" = ${userClientId}
          AND "product_id" = ${product.id}
          AND "playground_key" IS NULL
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      return this.sendGeneralMessage(
        tx,
        conversation.id,
        ConversationSenderType.CUSTOMER,
        normalizedContent,
        lockedConversation.lastMessageAt,
      );
    });
  }

  async sendGeneralAgentMessage(
    userBusinessId: string,
    id: string,
    content: string,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id,
          storeId,
          playgroundKey: null,
          generalChatKey: { not: null },
        },
        select: {
          id: true,
          generalChatKey: true,
          lastMessageAt: true,
        },
      });

      if (!conversation || !conversation.generalChatKey) {
        throw new NotFoundException('Conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "store_id" = ${storeId}
          AND "general_chat_key" = ${conversation.generalChatKey}
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      return this.sendGeneralMessage(
        tx,
        conversation.id,
        ConversationSenderType.AGENT,
        normalizedContent,
        lockedConversation.lastMessageAt,
      );
    });
  }

  async updateStatus(
    userBusinessId: string,
    id: string,
    status: ConversationStatus,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);

    const result = await this.prisma.conversation.updateMany({
      where: {
        id,
        storeId,
        playgroundKey: null,
      },
      data: {
        status,
      },
    });

    if (!result.count) {
      throw new NotFoundException('Conversation not found');
    }

    return this.findOne(userBusinessId, id);
  }

  async sendAgentMessage(
    userBusinessId: string,
    id: string,
    content: string,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    const exists = await this.prisma.conversation.findFirst({
      where: {
        id,
        storeId,
        playgroundKey: null,
      },
      select: {
        id: true,
      },
    });

    if (!exists) {
      throw new NotFoundException('Conversation not found');
    }

    await this.prisma.$transaction(async (tx) => {
      const createdAt = new Date();

      await tx.conversationMessage.create({
        data: {
          conversationId: id,
          senderType: ConversationSenderType.AGENT,
          messageType: ConversationMessageType.TEXT,
          content: normalizedContent,
          createdAt,
        },
      });

      await tx.conversation.update({
        where: {
          id,
        },
        data: {
          lastMessageAt: createdAt,
        },
      });
    });

    return this.findOne(userBusinessId, id);
  }

  async savePlaygroundCustomerMessage(
    userBusinessId: string,
    productId: string,
    conversationId: string,
    content: string,
  ): Promise<string> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    const playgroundKey = this.getPlaygroundKey(storeId, productId);

    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id: conversationId,
          storeId,
          productId,
          playgroundKey,
        },
        select: {
          id: true,
        },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "store_id" = ${storeId}
          AND "product_id" = ${productId}
          AND "playground_key" = ${playgroundKey}
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      const createdAt = new Date(
        Math.max(
          Date.now(),
          (lockedConversation.lastMessageAt?.getTime() ?? 0) + 1,
        ),
      );

      await tx.conversationMessage.create({
        data: {
          conversationId: conversation.id,
          senderType: ConversationSenderType.CUSTOMER,
          messageType: ConversationMessageType.TEXT,
          content: normalizedContent,
          createdAt,
        },
      });

      await tx.conversation.update({
        where: {
          id: conversation.id,
        },
        data: {
          lastMessageAt: createdAt,
        },
      });

      return conversation.id;
    });
  }

  async savePlaygroundBotMessage(
    userBusinessId: string,
    productId: string,
    conversationId: string,
    content: string,
  ): Promise<string> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    const playgroundKey = this.getPlaygroundKey(storeId, productId);

    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id: conversationId,
          storeId,
          productId,
          playgroundKey,
        },
        select: {
          id: true,
          lastMessageAt: true,
        },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "store_id" = ${storeId}
          AND "product_id" = ${productId}
          AND "playground_key" = ${playgroundKey}
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      const createdAt = new Date(
        Math.max(
          Date.now(),
          (lockedConversation.lastMessageAt?.getTime() ?? 0) + 1,
        ),
      );

      await tx.conversationMessage.create({
        data: {
          conversationId: conversation.id,
          senderType: ConversationSenderType.BOT,
          messageType: ConversationMessageType.TEXT,
          content: normalizedContent,
          metadata: {
            source: 'GEMINI',
          },
          createdAt,
        },
      });

      await tx.conversation.update({
        where: {
          id: conversation.id,
        },
        data: {
          lastMessageAt: createdAt,
        },
      });

      return conversation.id;
    });
  }

  async getOrCreatePlaygroundConversation(
    userBusinessId: string,
    productId: string,
    productName: string,
    greeting: string,
  ): Promise<ConversationModel> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedGreeting = greeting.trim();
    const normalizedProductName = productName.trim();

    if (!normalizedGreeting) {
      throw new BadRequestException('Conversation greeting is required');
    }

    const playgroundKey = this.getPlaygroundKey(storeId, productId);
    const createdAt = new Date();

    return this.prisma.$transaction((tx) =>
      tx.conversation.upsert({
        where: {
          playgroundKey,
        },
        create: {
          storeId,
          productId,
          playgroundKey,
          subject: `${normalizedProductName || 'Product'} inquiry`,
          lastMessageAt: createdAt,
          messages: {
            create: {
              senderType: ConversationSenderType.BOT,
              messageType: ConversationMessageType.TEXT,
              content: normalizedGreeting,
              createdAt,
            },
          },
        },
        update: {},
        include: {
          messages: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      }),
    );
  }

  async savePlaygroundExchange(
    userBusinessId: string,
    productId: string,
    conversationId: string | null,
    productName: string,
    greeting: string,
    question: string,
    answer: string,
    sourceMetadata: {
      source: 'BOT_MANAGER' | 'GEMINI';
      messageId?: string;
      followUpId?: string;
    },
  ): Promise<string> {
    const storeId = await this.getStoreId(userBusinessId);
    const normalizedGreeting = greeting.trim();
    const normalizedQuestion = question.trim();
    const normalizedAnswer = answer.trim();
    const normalizedConversationId = conversationId?.trim() || null;

    if (!normalizedGreeting || !normalizedQuestion || !normalizedAnswer) {
      throw new BadRequestException('Conversation messages are required');
    }

    const playgroundKey = this.getPlaygroundKey(storeId, productId);
    const subject = `${productName.trim() || 'Product'} inquiry`;

    return this.prisma.$transaction(async (tx) => {
      const conversation = normalizedConversationId
        ? await tx.conversation.findFirst({
            where: {
              id: normalizedConversationId,
              storeId,
              productId,
              playgroundKey,
            },
            select: {
              id: true,
              lastMessageAt: true,
            },
          })
        : await tx.conversation.upsert({
            where: {
              playgroundKey,
            },
            create: {
              storeId,
              productId,
              playgroundKey,
              subject,
              lastMessageAt: new Date(),
              messages: {
                create: {
                  senderType: ConversationSenderType.BOT,
                  messageType: ConversationMessageType.TEXT,
                  content: normalizedGreeting,
                },
              },
            },
            update: {},
            select: {
              id: true,
              lastMessageAt: true,
            },
          });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "store_id" = ${storeId}
          AND "product_id" = ${productId}
          AND "playground_key" = ${playgroundKey}
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      const latestMessage = await tx.conversationMessage.findFirst({
        where: {
          conversationId: conversation.id,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          senderType: true,
        },
      });

      if (
        latestMessage?.senderType === ConversationSenderType.CUSTOMER &&
        sourceMetadata.source === 'BOT_MANAGER'
      ) {
        throw new BadRequestException(
          'Bot replies are unavailable after a manual playground message',
        );
      }

      const questionCreatedAt = new Date(
        Math.max(
          Date.now(),
          (lockedConversation.lastMessageAt?.getTime() ?? 0) + 1,
        ),
      );
      const answerCreatedAt = new Date(questionCreatedAt.getTime() + 1);

      await tx.conversationMessage.createMany({
        data: [
          {
            conversationId: conversation.id,
            senderType: ConversationSenderType.CUSTOMER,
            messageType: ConversationMessageType.TEXT,
            content: normalizedQuestion,
            createdAt: questionCreatedAt,
          },
          {
            conversationId: conversation.id,
            senderType: ConversationSenderType.BOT,
            messageType: ConversationMessageType.TEXT,
            content: normalizedAnswer,
            metadata: sourceMetadata,
            createdAt: answerCreatedAt,
          },
        ],
      });

      await tx.conversation.update({
        where: {
          id: conversation.id,
        },
        data: {
          lastMessageAt: answerCreatedAt,
        },
      });

      return conversation.id;
    });
  }

  async deletePlaygroundConversation(
    userBusinessId: string,
    productId: string,
  ): Promise<boolean> {
    const storeId = await this.getStoreId(userBusinessId);

    const result = await this.prisma.conversation.deleteMany({
      where: {
        storeId,
        productId,
        playgroundKey: this.getPlaygroundKey(storeId, productId),
      },
    });

    return result.count > 0;
  }

  private async sendGeneralMessage(
    tx: Prisma.TransactionClient,
    conversationId: string,
    senderType: ConversationSenderType,
    content: string,
    lastMessageAt: Date | null,
  ): Promise<ConversationModel> {
    const createdAt = new Date(
      Math.max(Date.now(), (lastMessageAt?.getTime() ?? 0) + 1),
    );

    await tx.conversationMessage.create({
      data: {
        conversationId,
        senderType,
        messageType: ConversationMessageType.TEXT,
        content,
        createdAt,
      },
    });

    await tx.conversation.update({
      where: {
        id: conversationId,
      },
      data: {
        lastMessageAt: createdAt,
      },
    });

    const updated = await tx.conversation.findUnique({
      where: {
        id: conversationId,
      },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!updated) {
      throw new NotFoundException('Conversation not found');
    }

    return updated;
  }

  private getPlaygroundKey(storeId: string, productId: string): string {
    return `playground:${storeId}:${productId}`;
  }

  private async findStoreBySlugOrName(
    storeSlug: string,
  ): Promise<{ id: string }> {
    const store =
      (await this.prisma.store.findUnique({
        where: {
          slug: storeSlug,
        },
        select: {
          id: true,
        },
      })) ??
      (await this.prisma.store.findFirst({
        where: {
          name: {
            equals: storeSlug,
            mode: 'insensitive',
          },
        },
        select: {
          id: true,
        },
      }));

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store;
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
