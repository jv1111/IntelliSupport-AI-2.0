import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { PlaygroundMessageInput } from './dto/playground-message.input.js';
import { PlaygroundProductContextModel } from './models/playground-product-context.model.js';
import { PlaygroundMessageModel } from './models/playground-message.model.js';
import { PlaygroundService } from './playground.service.js';

interface PlaygroundGraphQLContext {
  req: Request;
}

@Resolver()
export class PlaygroundResolver {
  constructor(
    private readonly playgroundService: PlaygroundService,
    private readonly sessionsService: SessionsService,
    private readonly geminiService: GeminiService,
  ) {}

  @Mutation(() => PlaygroundProductContextModel)
  async playgroundProductContext(
    @Args('productId') productId: string,
    @Context() context: PlaygroundGraphQLContext,
  ): Promise<PlaygroundProductContextModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.playgroundService.getProductContext(user.id, productId);
  }

  @Mutation(() => String)
  async sendPlaygroundCustomerMessage(
    @Args('productId') productId: string,
    @Args('conversationId') conversationId: string,
    @Args('content') content: string,
    @Context() context: PlaygroundGraphQLContext,
  ): Promise<string> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.playgroundService.sendCustomerMessage(
      user.id,
      productId,
      conversationId,
      content,
    );
  }

  @Mutation(() => PlaygroundMessageModel)
  async sendPlaygroundMessage(
    @Args('input') input: PlaygroundMessageInput,
    @Context() context: PlaygroundGraphQLContext,
  ): Promise<PlaygroundMessageModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.playgroundService.sendMessage(user.id, input);
  }

  @Mutation(() => String)
  async sendPlaygroundGeminiMessage(
    @Args('productId') productId: string,
    @Args('conversationId') conversationId: string,
    @Args('content') content: string,
    @Context() context: PlaygroundGraphQLContext,
  ): Promise<string> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.playgroundService.sendGeminiMessage(
      user.id,
      productId,
      conversationId,
      content,
    );
  }

  @Mutation(() => String)
  async generatePlaygroundGeminiResponse(
    @Args('prompt') prompt: string,
    @Context() context: PlaygroundGraphQLContext,
  ): Promise<string> {
    await getBusinessUser(context.req, this.sessionsService);

    return this.geminiService.generateResponse(prompt);
  }
}
