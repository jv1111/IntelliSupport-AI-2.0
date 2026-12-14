import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { SampleProductModel } from './models/sample-product.model.js';
import { SamplesService } from './samples.service.js';

interface SamplesGraphQLContext {
  req: Request;
}

@Resolver(() => SampleProductModel)
export class SamplesResolver {
  constructor(
    private readonly samplesService: SamplesService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [SampleProductModel])
  async sampleProducts(
    @Context() context: SamplesGraphQLContext,
  ): Promise<SampleProductModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.samplesService.findAll(user.id);
  }

  @Mutation(() => SampleProductModel)
  async addSampleProduct(
    @Args('sampleKey') sampleKey: string,
    @Context() context: SamplesGraphQLContext,
  ): Promise<SampleProductModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.samplesService.add(user.id, sampleKey);
  }

  @Mutation(() => [SampleProductModel])
  async addAllSampleProducts(
    @Context() context: SamplesGraphQLContext,
  ): Promise<SampleProductModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.samplesService.addAll(user.id);
  }

  @Mutation(() => Boolean)
  async removeSampleProduct(
    @Args('sampleKey') sampleKey: string,
    @Context() context: SamplesGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.samplesService.remove(user.id, sampleKey);
  }

  @Mutation(() => Boolean)
  async removeAllSampleProducts(
    @Context() context: SamplesGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.samplesService.removeAll(user.id);
  }
}
