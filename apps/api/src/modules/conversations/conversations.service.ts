import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ConversationMessageType,
  ConversationSenderType,
  ConversationStatus,
} from '../../generated/prisma/enums.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StoreService } from '../store/store.service.js';
import { BotManagerService } from '../bot-manager/bot-manager.service.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { buildProductInquiryPrompt } from '../gemini/gemini.prompt.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';
import { ProductsService } from '../products/products.service.js';
import type { ConversationModel } from './models/conversation.model.js';

interface ClientInquiryBotQuestion {
  id: string;
  label: string;
  type: 'message' | 'followUp';
}

export interface ConversationDashboardItem {
  id: string;
  subject: string;
  customer: string;
  product: string;
  status: string;
  statusVariant: string;
  updatedAt: Date;
}

export interface ConversationDashboardSummary {
  total: number;
  previous: number;
  active: number;
  awaiting: number;
  recentConversations: ConversationDashboardItem[];
}

export interface ConversationDashboardActivity {
  id: string;
  type: 'ai' | 'message';
  title: string;
  description: string;
  createdAt: Date;
}

function getConversationMessageMetadata(
  metadata: Prisma.JsonValue | null,
): Prisma.JsonObject | null {
  if (
    metadata === null ||
    typeof metadata !== 'object' ||
    Array.isArray(metadata)
  ) {
    return null;
  }

  return metadata as Prisma.JsonObject;
}

function isBotRestarted(metadata: Prisma.JsonValue | null): boolean {
  return getConversationMessageMetadata(metadata)?.botRestarted === true;
}

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storeService: StoreService,
    private readonly botManagerService: BotManagerService,
    private readonly geminiService: GeminiService,
    private readonly knowledgeService: KnowledgeService,
    private readonly productsService: ProductsService,
  ) {}

  async getSummary(
    storeId: string,
    startDate: Date | null,
    previousStartDate: Date | null,
  ): Promise<ConversationDashboardSummary> {
    const conversationWhere: Prisma.ConversationWhereInput = {
      storeId,
      playgroundKey: null,
      ...(startDate ? { createdAt: { gte: startDate } } : {}),
    };

    const activeConversationWhere: Prisma.ConversationWhereInput = {
      storeId,
      playgroundKey: null,
      status: {
        in: [ConversationStatus.OPEN, ConversationStatus.IN_PROGRESS],
      },
      ...(startDate
        ? {
            OR: [
              { lastMessageAt: { gte: startDate } },
              {
                lastMessageAt: null,
                createdAt: { gte: startDate },
              },
            ],
          }
        : {}),
    };

    const previousConversationQuery =
      startDate && previousStartDate
        ? this.prisma.conversation.count({
            where: {
              storeId,
              playgroundKey: null,
              createdAt: {
                gte: previousStartDate,
                lt: startDate,
              },
            },
          })
        : Promise.resolve(0);

    const [total, previous, conversationGroups, recent] = await Promise.all([
      this.prisma.conversation.count({
        where: conversationWhere,
      }),
      previousConversationQuery,
      this.prisma.conversation.groupBy({
        by: ['status'],
        where: activeConversationWhere,
        _count: { _all: true },
      }),
      this.prisma.conversation.findMany({
        where: activeConversationWhere,
        select: {
          id: true,
          subject: true,
          customerName: true,
          customerEmail: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          lastMessageAt: true,
          product: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [
          { lastMessageAt: { sort: 'desc', nulls: 'last' } },
          { createdAt: 'desc' },
        ],
        take: 4,
      }),
    ]);

    const countByStatus = (status: ConversationStatus) =>
      conversationGroups.find((group) => group.status === status)?._count
        ._all ?? 0;

    return {
      total,
      previous,
      active: countByStatus(ConversationStatus.IN_PROGRESS),
      awaiting: countByStatus(ConversationStatus.OPEN),
      recentConversations: recent.map((conversation) =>
        this.toDashboardConversation(conversation),
      ),
    };
  }

  async getRecentDashboardActivities(
    storeId: string,
    startDate: Date | null,
  ): Promise<ConversationDashboardActivity[]> {
    const messageWhere: Prisma.ConversationMessageWhereInput = {
      ...(startDate ? { createdAt: { gte: startDate } } : {}),
      senderType: {
        in: [
          ConversationSenderType.CUSTOMER,
          ConversationSenderType.AGENT,
          ConversationSenderType.BOT,
        ],
      },
      conversation: {
        is: {
          storeId,
          playgroundKey: null,
        },
      },
    };

    const messages = await this.prisma.conversationMessage.findMany({
      where: messageWhere,
      select: {
        id: true,
        senderType: true,
        metadata: true,
        createdAt: true,
        conversation: {
          select: {
            subject: true,
            customerName: true,
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 10,
    });

    return messages.map((message) => this.toDashboardMessageActivity(message));
  }

  async findAll(
    userBusinessId: string,
    status?: ConversationStatus,
  ): Promise<ConversationModel[]> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);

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
        supportTicket: true,
      },
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });
  }

  async isClientInquiryInstantChatReplyEnabled(
    productId: string,
  ): Promise<boolean> {
    const normalizedProductId = productId.trim();

    if (!normalizedProductId) {
      throw new BadRequestException('Product ID is required');
    }

    const product = await this.prisma.product.findUnique({
      where: {
        id: normalizedProductId,
      },
      select: {
        store: {
          select: {
            userBusinessId: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.botManagerService.isInstantChatReplyEnabled(
      product.store.userBusinessId,
    );
  }

  async getClientInquiryBotQuestions(
    userClientId: string,
    productId: string,
    conversationId: string | null,
  ): Promise<ClientInquiryBotQuestion[]> {
    const normalizedProductId = productId.trim();
    const normalizedConversationId = conversationId?.trim() || null;

    if (!normalizedProductId) {
      throw new BadRequestException('Product ID is required');
    }

    const product = await this.prisma.product.findUnique({
      where: {
        id: normalizedProductId,
      },
      select: {
        id: true,
        storeId: true,
        store: {
          select: {
            userBusinessId: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const enabled = await this.botManagerService.isInstantChatReplyEnabled(
      product.store.userBusinessId,
    );

    if (!enabled) {
      return [];
    }

    const configuration = await this.botManagerService.findForProduct(
      product.store.userBusinessId,
      product.id,
    );

    if (!configuration) {
      return [];
    }

    if (normalizedConversationId) {
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: normalizedConversationId,
          storeId: product.storeId,
          productId: product.id,
          userClientId,
          playgroundKey: null,
          generalChatKey: null,
        },
        select: {
          messages: {
            take: 2,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            select: {
              senderType: true,
              metadata: true,
            },
          },
        },
      });

      if (!conversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      const latestMessage = conversation.messages[0];

      if (latestMessage && !isBotRestarted(latestMessage.metadata)) {
        if (latestMessage.senderType !== ConversationSenderType.BOT) {
          return [];
        }

        const metadata = getConversationMessageMetadata(latestMessage.metadata);

        if (!metadata && conversation.messages.length === 1) {
          return (configuration.messages ?? []).map(({ id, question }) => ({
            id,
            label: question,
            type: 'message',
          }));
        }

        if (metadata?.source !== 'BOT_MANAGER') {
          return [];
        }

        if (typeof metadata.messageId === 'string') {
          const message = await this.botManagerService.findMessage(
            product.store.userBusinessId,
            metadata.messageId,
            product.id,
          );

          return message.followUps.map(({ id, prompt }) => ({
            id,
            label: prompt,
            type: 'followUp',
          }));
        }

        if (typeof metadata.followUpId === 'string') {
          const followUp = await this.botManagerService.findFollowUp(
            product.store.userBusinessId,
            metadata.followUpId,
            product.id,
          );

          return followUp.nestedFollowUps.map(({ id, prompt }) => ({
            id,
            label: prompt,
            type: 'followUp',
          }));
        }

        return [];
      }
    }

    return (configuration.messages ?? []).map(({ id, question }) => ({
      id,
      label: question,
      type: 'message',
    }));
  }

  async sendClientInquiryBotReply(
    userClientId: string,
    username: string | null,
    productId: string,
    conversationId: string | null,
    questionId: string,
    questionType: string,
  ): Promise<{
    conversation: ConversationModel;
    nextFollowUps: ClientInquiryBotQuestion[];
  }> {
    const normalizedProductId = productId.trim();
    const normalizedQuestionId = questionId.trim();
    const normalizedConversationId = conversationId?.trim() || null;

    if (!normalizedProductId || !normalizedQuestionId) {
      throw new BadRequestException('Product and question are required');
    }

    if (questionType !== 'message' && questionType !== 'followUp') {
      throw new BadRequestException('Invalid bot question type');
    }

    const availableQuestions = await this.getClientInquiryBotQuestions(
      userClientId,
      normalizedProductId,
      normalizedConversationId,
    );

    if (
      !availableQuestions.some(
        (question) =>
          question.id === normalizedQuestionId &&
          question.type === questionType,
      )
    ) {
      throw new BadRequestException('Selected bot question is unavailable');
    }

    const product = await this.prisma.product.findUnique({
      where: {
        id: normalizedProductId,
      },
      select: {
        id: true,
        name: true,
        storeId: true,
        store: {
          select: {
            userBusinessId: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    let question: string;
    let answer: string;
    let nextFollowUps: { id: string; prompt: string }[];

    if (questionType === 'message') {
      const message = await this.botManagerService.findMessage(
        product.store.userBusinessId,
        normalizedQuestionId,
        product.id,
      );

      question = message.question;
      answer = message.answer;
      nextFollowUps = message.followUps.map(({ id, prompt }) => ({
        id,
        prompt,
      }));
    } else {
      const followUp = await this.botManagerService.findFollowUp(
        product.store.userBusinessId,
        normalizedQuestionId,
        product.id,
      );

      question = followUp.prompt;
      answer = followUp.answer;
      nextFollowUps = followUp.nestedFollowUps.map(({ id, prompt }) => ({
        id,
        prompt,
      }));
    }

    const conversation = await this.prisma.$transaction(async (tx) => {
      const existingConversation = normalizedConversationId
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
            },
          })
        : null;

      if (normalizedConversationId && !existingConversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      const targetConversation =
        existingConversation ??
        (await tx.conversation.create({
          data: {
            storeId: product.storeId,
            productId: product.id,
            userClientId,
            customerName: username,
            subject: product.name,
          },
          select: {
            id: true,
          },
        }));

      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${targetConversation.id}
          AND "store_id" = ${product.storeId}
          AND "product_id" = ${product.id}
          AND "user_client_id" = ${userClientId}
          AND "playground_key" IS NULL
          AND "general_chat_key" IS NULL
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      await this.ensureSupportTicketOpen(tx, targetConversation.id);

      const latestMessage = await tx.conversationMessage.findFirst({
        where: {
          conversationId: targetConversation.id,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          senderType: true,
          metadata: true,
        },
      });

      const startsOver =
        !latestMessage || isBotRestarted(latestMessage.metadata);

      if (startsOver && questionType !== 'message') {
        throw new BadRequestException('Follow-up question is unavailable');
      }

      if (latestMessage && !startsOver) {
        if (latestMessage.senderType !== ConversationSenderType.BOT) {
          throw new BadRequestException(
            'Bot replies are unavailable after a manual conversation message',
          );
        }

        const metadata = getConversationMessageMetadata(latestMessage.metadata);

        if (metadata?.source !== 'BOT_MANAGER') {
          const messageCount = await tx.conversationMessage.count({
            where: {
              conversationId: targetConversation.id,
            },
          });

          if (
            metadata !== null ||
            questionType !== 'message' ||
            messageCount !== 1
          ) {
            throw new BadRequestException('Bot reply is unavailable');
          }
        } else if (typeof metadata.messageId === 'string') {
          const previousMessage = await this.botManagerService.findMessage(
            product.store.userBusinessId,
            metadata.messageId,
            product.id,
          );

          if (
            questionType !== 'followUp' ||
            !previousMessage.followUps.some(
              (followUp) => followUp.id === normalizedQuestionId,
            )
          ) {
            throw new BadRequestException('Follow-up question is unavailable');
          }
        } else if (typeof metadata.followUpId === 'string') {
          const previousFollowUp = await this.botManagerService.findFollowUp(
            product.store.userBusinessId,
            metadata.followUpId,
            product.id,
          );

          if (
            questionType !== 'followUp' ||
            !previousFollowUp.nestedFollowUps.some(
              (followUp) => followUp.id === normalizedQuestionId,
            )
          ) {
            throw new BadRequestException('Follow-up question is unavailable');
          }
        } else {
          throw new BadRequestException('Bot reply is unavailable');
        }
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
            conversationId: targetConversation.id,
            senderType: ConversationSenderType.CUSTOMER,
            messageType: ConversationMessageType.TEXT,
            content: question,
            createdAt: questionCreatedAt,
          },
          {
            conversationId: targetConversation.id,
            senderType: ConversationSenderType.BOT,
            messageType: ConversationMessageType.TEXT,
            content: answer,
            metadata: {
              source: 'BOT_MANAGER',
              ...(questionType === 'message'
                ? { messageId: normalizedQuestionId }
                : { followUpId: normalizedQuestionId }),
            },
            createdAt: answerCreatedAt,
          },
        ],
      });

      await tx.conversation.update({
        where: {
          id: targetConversation.id,
        },
        data: {
          lastMessageAt: answerCreatedAt,
        },
      });

      const updated = await tx.conversation.findUnique({
        where: {
          id: targetConversation.id,
        },
        include: {
          messages: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      });

      if (!updated) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      return updated;
    });

    return {
      conversation,
      nextFollowUps: nextFollowUps.map(({ id, prompt }) => ({
        id,
        label: prompt,
        type: 'followUp',
      })),
    };
  }

  async restartClientInquiryBot(
    userClientId: string,
    productId: string,
    conversationId: string,
  ): Promise<ClientInquiryBotQuestion[]> {
    const normalizedProductId = productId.trim();
    const normalizedConversationId = conversationId.trim();

    if (!normalizedProductId || !normalizedConversationId) {
      throw new BadRequestException('Product and conversation are required');
    }

    await this.prisma.$transaction(async (tx) => {
      const [lockedConversation] = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "conversation"
        WHERE "id" = ${normalizedConversationId}
          AND "product_id" = ${normalizedProductId}
          AND "user_client_id" = ${userClientId}
          AND "playground_key" IS NULL
          AND "general_chat_key" IS NULL
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      const latestMessage = await tx.conversationMessage.findFirst({
        where: {
          conversationId: lockedConversation.id,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          metadata: true,
        },
      });

      if (!latestMessage) {
        return;
      }

      const metadata =
        getConversationMessageMetadata(latestMessage.metadata) ?? {};

      await tx.conversationMessage.update({
        where: {
          id: latestMessage.id,
        },
        data: {
          metadata: {
            ...metadata,
            botRestarted: true,
          },
        },
      });
    });

    return this.getClientInquiryBotQuestions(
      userClientId,
      normalizedProductId,
      normalizedConversationId,
    );
  }

  async sendClientInquiryGeminiReply(
    userClientId: string,
    conversationId: string,
    content: string,
    traceId: string,
  ): Promise<ConversationModel> {
    const normalizedConversationId = conversationId.trim();
    const normalizedContent = content.trim();

    if (!normalizedConversationId || !normalizedContent) {
      throw new BadRequestException(
        'Conversation and message content are required',
      );
    }

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: normalizedConversationId,
        userClientId,
        productId: { not: null },
        playgroundKey: null,
        generalChatKey: null,
      },
      select: {
        id: true,
        productId: true,
        store: {
          select: {
            userBusinessId: true,
          },
        },
      },
    });

    if (!conversation?.productId) {
      throw new NotFoundException('Inquiry conversation not found');
    }

    const customerMessage = await this.prisma.conversationMessage.findFirst({
      where: {
        conversationId: conversation.id,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        senderType: true,
        content: true,
      },
    });

    if (
      !customerMessage ||
      customerMessage.senderType !== ConversationSenderType.CUSTOMER ||
      customerMessage.content !== normalizedContent
    ) {
      throw new BadRequestException(
        'The latest conversation message is unavailable for an AI response',
      );
    }

    const userBusinessId = conversation.store.userBusinessId;
    const [product, knowledgeArticles, botConfiguration] = await Promise.all([
      this.productsService.findOne(userBusinessId, conversation.productId),
      this.knowledgeService.findForProduct(
        userBusinessId,
        conversation.productId,
      ),
      this.botManagerService.findForProduct(
        userBusinessId,
        conversation.productId,
      ),
    ]);

    const prompt = buildProductInquiryPrompt({
      product,
      knowledgeArticles,
      botConfiguration,
      customerMessage: normalizedContent,
    });

    const geminiStartedAt = Date.now();
    let response: string;

    try {
      response = await this.geminiService.generateResponse(prompt, traceId);
    } catch (error) {
      console.error(
        `[Conversations][${traceId}] Gemini generation failed after ${Date.now() - geminiStartedAt}ms`,
        error,
      );

      response =
        "AI failed to generate a message. We'll connect you to our agent shortly.";
    }

    const updatedConversation = await this.prisma.$transaction(async (tx) => {
      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${conversation.id}
          AND "user_client_id" = ${userClientId}
          AND "product_id" = ${conversation.productId}
          AND "playground_key" IS NULL
          AND "general_chat_key" IS NULL
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      await this.ensureSupportTicketOpen(tx, conversation.id);

      const latestMessage = await tx.conversationMessage.findFirst({
        where: {
          conversationId: conversation.id,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          senderType: true,
        },
      });

      if (
        latestMessage?.id !== customerMessage.id ||
        latestMessage.senderType !== ConversationSenderType.CUSTOMER
      ) {
        throw new BadRequestException(
          'A newer conversation message was sent before the AI response was ready',
        );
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
          content: response,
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

      const updated = await tx.conversation.findUnique({
        where: {
          id: conversation.id,
        },
        include: {
          messages: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      });

      if (!updated) {
        throw new NotFoundException('Inquiry conversation not found');
      }

      return updated;
    });

    return updatedConversation;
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
        supportTicket: true,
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

      await this.ensureSupportTicketOpen(tx, lockedConversation.id);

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

      await this.ensureSupportTicketOpen(tx, conversation.id);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);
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

      await this.ensureSupportTicketOpen(tx, conversation.id);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);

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
    const storeId = await this.storeService.getStoreId(userBusinessId);
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    await this.prisma.$transaction(async (tx) => {
      const [lockedConversation] = await tx.$queryRaw<
        { id: string; lastMessageAt: Date | null }[]
      >`
        SELECT "id", "last_message_at" AS "lastMessageAt"
        FROM "conversation"
        WHERE "id" = ${id}
          AND "store_id" = ${storeId}
          AND "playground_key" IS NULL
        FOR UPDATE
      `;

      if (!lockedConversation) {
        throw new NotFoundException('Conversation not found');
      }

      await this.ensureSupportTicketOpen(tx, lockedConversation.id);

      const createdAt = new Date(
        Math.max(
          Date.now(),
          (lockedConversation.lastMessageAt?.getTime() ?? 0) + 1,
        ),
      );

      await tx.conversationMessage.create({
        data: {
          conversationId: lockedConversation.id,
          senderType: ConversationSenderType.AGENT,
          messageType: ConversationMessageType.TEXT,
          content: normalizedContent,
          createdAt,
        },
      });

      await tx.conversation.update({
        where: {
          id: lockedConversation.id,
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
    const storeId = await this.storeService.getStoreId(userBusinessId);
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
    const storeId = await this.storeService.getStoreId(userBusinessId);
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
    const storeId = await this.storeService.getStoreId(userBusinessId);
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
    const storeId = await this.storeService.getStoreId(userBusinessId);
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
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const result = await this.prisma.conversation.deleteMany({
      where: {
        storeId,
        productId,
        playgroundKey: this.getPlaygroundKey(storeId, productId),
      },
    });

    return result.count > 0;
  }

  private toDashboardConversation(conversation: {
    id: string;
    subject: string | null;
    customerName: string | null;
    customerEmail: string | null;
    status: ConversationStatus;
    updatedAt: Date;
    lastMessageAt: Date | null;
    product: {
      name: string;
    } | null;
  }): ConversationDashboardItem {
    const isAwaitingReply = conversation.status === ConversationStatus.OPEN;

    return {
      id: conversation.id,
      subject:
        conversation.subject?.trim() ||
        (conversation.product?.name
          ? `${conversation.product.name} inquiry`
          : 'General inquiry'),
      customer:
        conversation.customerName?.trim() ||
        conversation.customerEmail?.trim() ||
        'Customer',
      product: conversation.product?.name ?? 'General inquiry',
      status: isAwaitingReply ? 'Awaiting Reply' : 'Active',
      statusVariant: isAwaitingReply ? 'warning' : 'info',
      updatedAt: conversation.lastMessageAt ?? conversation.updatedAt,
    };
  }

  private toDashboardMessageActivity(message: {
    id: string;
    senderType: ConversationSenderType;
    metadata: Prisma.JsonValue | null;
    createdAt: Date;
    conversation: {
      subject: string | null;
      customerName: string | null;
      product: {
        name: string;
      } | null;
    };
  }): ConversationDashboardActivity {
    const metadata =
      message.metadata !== null &&
      typeof message.metadata === 'object' &&
      !Array.isArray(message.metadata)
        ? (message.metadata as Prisma.JsonObject)
        : null;

    const isGeminiReply = metadata?.source === 'GEMINI';
    const isBotReply = message.senderType === ConversationSenderType.BOT;

    const customer = message.conversation.customerName?.trim() || 'A customer';

    const subject =
      message.conversation.subject?.trim() ||
      message.conversation.product?.name ||
      'a conversation';

    const title = isBotReply
      ? isGeminiReply
        ? 'AI auto-reply'
        : 'Instant chat reply'
      : message.senderType === ConversationSenderType.AGENT
        ? 'Agent reply'
        : 'New message';

    const description = isBotReply
      ? `Automated response sent in ${customer}'s ${subject}`
      : message.senderType === ConversationSenderType.AGENT
        ? `A business agent replied to ${customer} about ${subject}`
        : `${customer} sent a message about ${subject}`;

    return {
      id: `message-${message.id}`,
      type: isBotReply ? 'ai' : 'message',
      title,
      description,
      createdAt: message.createdAt,
    };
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
        supportTicket: true,
      },
    });

    if (!updated) {
      throw new NotFoundException('Conversation not found');
    }

    return updated;
  }

  private async ensureSupportTicketOpen(
    tx: Prisma.TransactionClient,
    conversationId: string,
  ): Promise<void> {
    const [supportTicket] = await tx.$queryRaw<{ status: string }[]>`
      SELECT "status"
      FROM "support_ticket"
      WHERE "conversation_id" = ${conversationId}
      FOR UPDATE
    `;

    if (supportTicket?.status === 'CLOSED') {
      throw new BadRequestException(
        'This ticket is closed. Messages cannot be sent.',
      );
    }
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
}
