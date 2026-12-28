import { UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { getClientSessionToken } from '../client-auth/client-session-cookie.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { ConversationStatus } from '../../generated/prisma/enums.js';
import { ConversationModel } from './models/conversation.model.js';
import { ConversationsGateway } from './conversations.gateway.js';
import { ConversationsService } from './conversations.service.js';
import { ClientInquiryBotQuestionModel } from './models/client-inquiry-bot-question.model.js';
import { ClientInquiryBotReplyModel } from './models/client-inquiry-bot-reply.model.js';

interface ConversationsGraphQLContext {
  req: Request;
}

@Resolver(() => ConversationModel)
export class ConversationsResolver {
  constructor(
    private readonly conversationsService: ConversationsService,
    private readonly sessionsService: SessionsService,
    private readonly conversationsGateway: ConversationsGateway,
  ) {}

  @Query(() => [ConversationModel])
  async conversations(
    @Context() context: ConversationsGraphQLContext,
    @Args('status', { type: () => ConversationStatus, nullable: true })
    status?: ConversationStatus,
  ): Promise<ConversationModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.conversationsService.findAll(user.id, status);
  }

  @Query(() => ConversationModel)
  async conversation(
    @Args('id') id: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.conversationsService.findOne(user.id, id);
  }

  @Query(() => [ConversationModel])
  async generalChatConversations(
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.conversationsService.findGeneralConversations(user.id);
  }

  @Query(() => ConversationModel)
  async generalChatConversation(
    @Args('id') id: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.conversationsService.findGeneralConversation(user.id, id);
  }

  @Query(() => [ConversationModel])
  async clientConversations(
    @Args('storeSlug') storeSlug: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel[]> {
    const user = await this.getClientUser(context.req);

    return this.conversationsService.findClientConversations(
      user.id,
      storeSlug,
    );
  }

  @Query(() => Boolean)
  async clientInquiryInstantChatReplyEnabled(
    @Args('productId') productId: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<boolean> {
    await this.getClientUser(context.req);

    return this.conversationsService.isClientInquiryInstantChatReplyEnabled(
      productId,
    );
  }

  @Query(() => [ClientInquiryBotQuestionModel])
  async clientInquiryBotQuestions(
    @Args('productId') productId: string,
    @Args('conversationId', { type: () => String, nullable: true })
    conversationId: string | null,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ClientInquiryBotQuestionModel[]> {
    const user = await this.getClientUser(context.req);

    return this.conversationsService.getClientInquiryBotQuestions(
      user.id,
      productId,
      conversationId,
    );
  }

  @Mutation(() => ConversationModel)
  async createOrGetClientGeneralConversation(
    @Args('storeSlug') storeSlug: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await this.getClientUser(context.req);

    return this.conversationsService.getOrCreateClientGeneralConversation(
      user.id,
      user.username,
      storeSlug,
    );
  }

  @Mutation(() => ConversationModel)
  async sendClientGeneralConversationMessage(
    @Args('id') id: string,
    @Args('content') content: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await this.getClientUser(context.req);

    const conversation =
      await this.conversationsService.sendClientGeneralMessage(
        user.id,
        id,
        content,
      );

    this.conversationsGateway.publishMessage(conversation);

    return conversation;
  }

  @Mutation(() => ConversationModel)
  async sendClientInquiryMessage(
    @Args('productId') productId: string,
    @Args('content') content: string,
    @Args('conversationId', { type: () => String, nullable: true })
    conversationId: string | null,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await this.getClientUser(context.req);

    const conversation =
      await this.conversationsService.sendClientInquiryMessage(
        user.id,
        user.username,
        productId,
        conversationId,
        content,
      );

    this.conversationsGateway.publishMessage(conversation);

    return conversation;
  }

  @Mutation(() => ClientInquiryBotReplyModel)
  async sendClientInquiryBotReply(
    @Args('productId') productId: string,
    @Args('questionId') questionId: string,
    @Args('questionType', { type: () => String }) questionType: string,
    @Args('conversationId', { type: () => String, nullable: true })
    conversationId: string | null,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ClientInquiryBotReplyModel> {
    const user = await this.getClientUser(context.req);

    const result = await this.conversationsService.sendClientInquiryBotReply(
      user.id,
      user.username,
      productId,
      conversationId,
      questionId,
      questionType,
    );

    this.conversationsGateway.publishMessages(result.conversation);

    return result;
  }

  @Mutation(() => [ClientInquiryBotQuestionModel])
  async restartClientInquiryBot(
    @Args('productId') productId: string,
    @Args('conversationId') conversationId: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ClientInquiryBotQuestionModel[]> {
    const user = await this.getClientUser(context.req);

    return this.conversationsService.restartClientInquiryBot(
      user.id,
      productId,
      conversationId,
    );
  }

  @Mutation(() => ConversationModel)
  async sendGeneralChatMessage(
    @Args('id') id: string,
    @Args('content') content: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    const conversation =
      await this.conversationsService.sendGeneralAgentMessage(
        user.id,
        id,
        content,
      );

    this.conversationsGateway.publishMessage(conversation);

    return conversation;
  }

  @Mutation(() => ConversationModel)
  async updateConversationStatus(
    @Args('id') id: string,
    @Args('status', { type: () => ConversationStatus })
    status: ConversationStatus,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.conversationsService.updateStatus(user.id, id, status);
  }

  @Mutation(() => ConversationModel)
  async sendAgentConversationMessage(
    @Args('id') id: string,
    @Args('content') content: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    const conversation = await this.conversationsService.sendAgentMessage(
      user.id,
      id,
      content,
    );

    this.conversationsGateway.publishMessage(conversation);

    return conversation;
  }

  @Mutation(() => ConversationModel)
  async sendClientInquiryGeminiReply(
    @Args('conversationId') conversationId: string,
    @Args('content') content: string,
    @Context() context: ConversationsGraphQLContext,
  ): Promise<ConversationModel> {
    const traceId = randomUUID();
    const requestStartedAt = Date.now();

    try {
      const user = await this.getClientUser(context.req);
      const conversation =
        await this.conversationsService.sendClientInquiryGeminiReply(
          user.id,
          conversationId,
          content,
          traceId,
        );

      this.conversationsGateway.publishMessage(conversation);

      return conversation;
    } catch (error) {
      console.error(
        `[Conversations][${traceId}] Inquiry AI request failed after ${Date.now() - requestStartedAt}ms`,
        error,
      );

      throw error;
    }
  }

  private async getClientUser(request: Request) {
    const sessionToken = getClientSessionToken(request);
    const user = sessionToken
      ? await this.sessionsService.validateClient(sessionToken)
      : null;

    if (!user) {
      throw new UnauthorizedException('Client authentication required');
    }

    return user;
  }
}
