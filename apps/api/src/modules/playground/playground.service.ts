import { BadRequestException, Injectable } from '@nestjs/common';
import { ConversationSenderType } from '../../generated/prisma/enums.js';
import { BotManagerService } from '../bot-manager/bot-manager.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { ProductsService } from '../products/products.service.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { buildProductInquiryPrompt } from '../gemini/gemini.prompt.js';
import { temporary_delay } from '../../common/temporary-delay.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';
import type { PlaygroundMessageInput } from './dto/playground-message.input.js';
import { PlaygroundMessageSource } from './dto/playground-message.input.js';
import type { PlaygroundBotMessageOptionModel } from './models/playground-bot-message-option.model.js';
import type { PlaygroundMessageModel } from './models/playground-message.model.js';
import type { PlaygroundProductContextModel } from './models/playground-product-context.model.js';

@Injectable()
export class PlaygroundService {
  constructor(
    private readonly productsService: ProductsService,
    private readonly botManagerService: BotManagerService,
    private readonly conversationsService: ConversationsService,
    private readonly geminiService: GeminiService,
    private readonly knowledgeService: KnowledgeService,
  ) {}

  async getProductContext(
    userBusinessId: string,
    productId: string,
  ): Promise<PlaygroundProductContextModel> {
    const product = await this.productsService.findOne(
      userBusinessId,
      productId,
    );

    const greeting = `Hi there! Thanks for your interest in ${product.name}. What would you like to know?`;

    const instantChatReplyEnabled =
      await this.botManagerService.isInstantChatReplyEnabled(userBusinessId);

    const [configuration, conversation] = await Promise.all([
      instantChatReplyEnabled
        ? this.botManagerService.findForProduct(userBusinessId, productId)
        : Promise.resolve(null),
      this.conversationsService.getOrCreatePlaygroundConversation(
        userBusinessId,
        productId,
        product.name,
        greeting,
      ),
    ]);

    let botMessages: PlaygroundBotMessageOptionModel[] =
      configuration?.messages?.map(({ id, question }) => ({
        id,
        question,
        type: 'message' as const,
      })) ?? [];

    const conversationMessages = conversation.messages ?? [];
    if (
      conversationMessages[conversationMessages.length - 1]?.senderType ===
      ConversationSenderType.CUSTOMER
    ) {
      botMessages = [];
    }

    const messageCount = conversationMessages.length;
    const latestCustomerMessage = conversationMessages[messageCount - 2];
    const latestBotMessage = conversationMessages[messageCount - 1];

    if (
      latestCustomerMessage?.senderType === ConversationSenderType.CUSTOMER &&
      latestBotMessage?.senderType === ConversationSenderType.BOT
    ) {
      const metadata =
        latestBotMessage.metadata &&
        typeof latestBotMessage.metadata === 'object' &&
        !Array.isArray(latestBotMessage.metadata)
          ? (latestBotMessage.metadata as Record<string, unknown>)
          : null;

      if (metadata?.source === 'BOT_MANAGER') {
        if (typeof metadata.messageId === 'string') {
          const selectedMessage = (configuration?.messages ?? []).find(
            ({ id }) => id === metadata.messageId,
          );

          botMessages =
            selectedMessage?.followUps.map(({ id, prompt }) => ({
              id,
              question: prompt,
              type: 'followUp' as const,
            })) ?? [];
        } else if (typeof metadata.followUpId === 'string') {
          const selectedFollowUp = (configuration?.messages ?? [])
            .flatMap(({ followUps }) => followUps)
            .flatMap((followUp) => [followUp, ...followUp.nestedFollowUps])
            .find(({ id }) => id === metadata.followUpId);

          botMessages =
            selectedFollowUp?.nestedFollowUps.map(({ id, prompt }) => ({
              id,
              question: prompt,
              type: 'followUp' as const,
            })) ?? [];
        } else {
          botMessages = [];
        }
      } else if (!metadata) {
        const matchingOptions: PlaygroundBotMessageOptionModel[][] = [];

        for (const message of configuration?.messages ?? []) {
          if (
            message.question === latestCustomerMessage.content &&
            message.answer === latestBotMessage.content
          ) {
            matchingOptions.push(
              message.followUps.map(({ id, prompt }) => ({
                id,
                question: prompt,
                type: 'followUp' as const,
              })),
            );
          }

          for (const followUp of message.followUps) {
            if (
              followUp.prompt === latestCustomerMessage.content &&
              followUp.answer === latestBotMessage.content
            ) {
              matchingOptions.push(
                followUp.nestedFollowUps.map(({ id, prompt }) => ({
                  id,
                  question: prompt,
                  type: 'followUp' as const,
                })),
              );
            }

            for (const nestedFollowUp of followUp.nestedFollowUps) {
              if (
                nestedFollowUp.prompt === latestCustomerMessage.content &&
                nestedFollowUp.answer === latestBotMessage.content
              ) {
                matchingOptions.push([]);
              }
            }
          }
        }

        if (matchingOptions.length === 1) {
          botMessages = matchingOptions[0] ?? [];
        } else if (matchingOptions.length > 1) {
          botMessages = [];
        }
      } else if (metadata?.source === 'GEMINI') {
        botMessages = [];
      }
    }

    return {
      product,
      botMessages,
      conversation,
    };
  }

  async deleteConversation(
    userBusinessId: string,
    productId: string,
  ): Promise<boolean> {
    return this.conversationsService.deletePlaygroundConversation(
      userBusinessId,
      productId,
    );
  }

  async sendCustomerMessage(
    userBusinessId: string,
    productId: string,
    conversationId: string,
    content: string,
  ): Promise<string> {
    await this.productsService.findOne(userBusinessId, productId);
    await temporary_delay(3000);

    return this.conversationsService.savePlaygroundCustomerMessage(
      userBusinessId,
      productId,
      conversationId,
      content,
    );
  }

  async sendGeminiMessage(
    userBusinessId: string,
    productId: string,
    conversationId: string,
    content: string,
    traceId: string,
  ): Promise<string> {
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      throw new BadRequestException('Message content is required');
    }

    const product = await this.productsService.findOne(
      userBusinessId,
      productId,
    );

    const knowledgeStartedAt = Date.now();
    const botManagerStartedAt = Date.now();

    const [knowledgeArticles, botConfiguration] = await Promise.all([
      this.knowledgeService
        .findForProduct(userBusinessId, productId)
        .then((articles) => {
          return articles;
        })
        .catch((error: unknown) => {
          console.error(
            `[Playground][${traceId}] Knowledge retrieval failed after ${Date.now() - knowledgeStartedAt}ms`,
            error,
          );

          throw error;
        }),
      this.botManagerService
        .findForProduct(userBusinessId, productId)
        .then((configuration) => {
          return configuration;
        })
        .catch((error: unknown) => {
          console.error(
            `[Playground][${traceId}] Bot Manager retrieval failed after ${Date.now() - botManagerStartedAt}ms`,
            error,
          );

          throw error;
        }),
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
        `[Playground][${traceId}] Gemini generation failed after ${Date.now() - geminiStartedAt}ms`,
        error,
      );

      response =
        "AI failed to generate a message. We'll connect you to our agent shortly.";
    }

    await this.conversationsService.savePlaygroundBotMessage(
      userBusinessId,
      productId,
      conversationId,
      response,
    );

    return response;
  }

  async sendMessage(
    userBusinessId: string,
    input: PlaygroundMessageInput,
  ): Promise<PlaygroundMessageModel> {
    const product = await this.productsService.findOne(
      userBusinessId,
      input.productId,
    );

    if (input.source !== PlaygroundMessageSource.BOT_MANAGER) {
      throw new BadRequestException('Unsupported playground message source');
    }

    const messageId = input.messageId?.trim();
    const followUpId = input.followUpId?.trim();

    if (Boolean(messageId) === Boolean(followUpId)) {
      throw new BadRequestException(
        'Provide either a bot message ID or a follow-up ID',
      );
    }

    const instantChatReplyEnabled =
      await this.botManagerService.isInstantChatReplyEnabled(userBusinessId);

    if (!instantChatReplyEnabled) {
      throw new BadRequestException('Instant Chat Reply is disabled');
    }

    let response: {
      question: string;
      answer: string;
      nextFollowUps: { id: string; prompt: string }[];
    };

    if (messageId) {
      const message = await this.botManagerService.findMessage(
        userBusinessId,
        messageId,
        input.productId,
      );

      response = {
        question: message.question,
        answer: message.answer,
        nextFollowUps: message.followUps.map(({ id, prompt }) => ({
          id,
          prompt,
        })),
      };
    } else {
      const followUp = await this.botManagerService.findFollowUp(
        userBusinessId,
        followUpId!,
        input.productId,
      );

      response = {
        question: followUp.prompt,
        answer: followUp.answer,
        nextFollowUps: followUp.nestedFollowUps.map(({ id, prompt }) => ({
          id,
          prompt,
        })),
      };
    }

    const conversationId =
      await this.conversationsService.savePlaygroundExchange(
        userBusinessId,
        input.productId,
        input.conversationId?.trim() || null,
        product.name,
        `Hi there! Thanks for your interest in ${product.name}. What would you like to know?`,
        response.question,
        response.answer,
        {
          source: 'BOT_MANAGER',
          ...(messageId ? { messageId } : { followUpId }),
        },
      );

    return {
      ...response,
      source: input.source,
      conversationId,
    };
  }
}
