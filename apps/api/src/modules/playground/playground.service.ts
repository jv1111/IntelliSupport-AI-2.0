import { BadRequestException, Injectable } from '@nestjs/common';
import { BotManagerService } from '../bot-manager/bot-manager.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { ProductsService } from '../products/products.service.js';
import type { PlaygroundMessageInput } from './dto/playground-message.input.js';
import { PlaygroundMessageSource } from './dto/playground-message.input.js';
import type { PlaygroundMessageModel } from './models/playground-message.model.js';
import type { PlaygroundProductContextModel } from './models/playground-product-context.model.js';

@Injectable()
export class PlaygroundService {
  constructor(
    private readonly productsService: ProductsService,
    private readonly botManagerService: BotManagerService,
    private readonly conversationsService: ConversationsService,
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

    const [configuration, conversation] = await Promise.all([
      this.botManagerService.findForProduct(userBusinessId, productId),
      this.conversationsService.getOrCreatePlaygroundConversation(
        userBusinessId,
        productId,
        product.name,
        greeting,
      ),
    ]);

    return {
      product,
      botMessages:
        configuration?.messages?.map(({ id, question }) => ({
          id,
          question,
        })) ?? [],
      conversation,
    };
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
      );

    return {
      ...response,
      source: input.source,
      conversationId,
    };
  }
}
