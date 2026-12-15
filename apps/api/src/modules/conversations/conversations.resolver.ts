import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { ConversationStatus } from '../../generated/prisma/enums.js';
import { ConversationModel } from './models/conversation.model.js';
import { ConversationsService } from './conversations.service.js';

interface ConversationsGraphQLContext {
  req: Request;
}

@Resolver(() => ConversationModel)
export class ConversationsResolver {
  constructor(
    private readonly conversationsService: ConversationsService,
    private readonly sessionsService: SessionsService,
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

    return this.conversationsService.sendAgentMessage(user.id, id, content);
  }
}
