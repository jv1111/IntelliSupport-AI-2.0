import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { UpdateStoreInput } from './dto/update-store.input.js';
import { StoreModel } from './models/store.model.js';
import { StoreService } from './store.service.js';

interface StoreGraphQLContext {
  req: Request;
}

@Resolver(() => StoreModel)
export class StoreResolver {
  constructor(
    private readonly storeService: StoreService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => StoreModel)
  async myStore(@Context() context: StoreGraphQLContext): Promise<StoreModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.storeService.findByOwner(user.id);
  }

  @Mutation(() => StoreModel)
  async updateMyStore(
    @Context() context: StoreGraphQLContext,
    @Args('input') input: UpdateStoreInput,
  ): Promise<StoreModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.storeService.update(user.id, input);
  }
}
