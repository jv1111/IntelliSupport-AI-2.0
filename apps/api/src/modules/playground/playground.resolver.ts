import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { randomUUID } from 'node:crypto';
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
    const traceId = randomUUID();
    const requestStartedAt = Date.now();

    console.log(`[Playground][${traceId}] Request received`);

    try {
      const authenticationStartedAt = Date.now();

      const user = await getBusinessUser(context.req, this.sessionsService);

      console.log(
        `[Playground][${traceId}] Authentication completed in ${Date.now() - authenticationStartedAt}ms`,
      );

      const response = await this.playgroundService.sendGeminiMessage(
        user.id,
        productId,
        conversationId,
        content,
        traceId,
      );

      console.log(
        `[Playground][${traceId}] Resolver completed in ${Date.now() - requestStartedAt}ms`,
      );

      return response;
    } catch (error) {
      console.error(
        `[Playground][${traceId}] Request failed after ${Date.now() - requestStartedAt}ms`,
        error,
      );

      throw error;
    }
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
