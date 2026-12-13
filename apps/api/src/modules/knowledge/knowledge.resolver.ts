import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { CreateKnowledgeArticleInput } from './dto/create-knowledge-article.input.js';
import { UpdateKnowledgeArticleInput } from './dto/update-knowledge-article.input.js';
import { KnowledgeArticleModel } from './models/knowledge-article.model.js';
import { KnowledgeService } from './knowledge.service.js';

interface KnowledgeGraphQLContext {
  req: Request;
}

@Resolver(() => KnowledgeArticleModel)
export class KnowledgeResolver {
  constructor(
    private readonly knowledgeService: KnowledgeService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [KnowledgeArticleModel])
  async knowledgeArticles(
    @Context() context: KnowledgeGraphQLContext,
  ): Promise<KnowledgeArticleModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.knowledgeService.findAll(user.id);
  }

  @Query(() => KnowledgeArticleModel)
  async knowledgeArticle(
    @Args('id') id: string,
    @Context() context: KnowledgeGraphQLContext,
  ): Promise<KnowledgeArticleModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.knowledgeService.findOne(user.id, id);
  }

  @Mutation(() => KnowledgeArticleModel)
  async createKnowledgeArticle(
    @Args('input') input: CreateKnowledgeArticleInput,
    @Context() context: KnowledgeGraphQLContext,
  ): Promise<KnowledgeArticleModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.knowledgeService.create(user.id, input);
  }

  @Mutation(() => KnowledgeArticleModel)
  async updateKnowledgeArticle(
    @Args('id') id: string,
    @Args('input') input: UpdateKnowledgeArticleInput,
    @Context() context: KnowledgeGraphQLContext,
  ): Promise<KnowledgeArticleModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.knowledgeService.update(user.id, id, input);
  }

  @Mutation(() => Boolean)
  async deleteKnowledgeArticle(
    @Args('id') id: string,
    @Context() context: KnowledgeGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.knowledgeService.remove(user.id, id);
  }

  @ResolveField(() => String, { nullable: true })
  productName(@Parent() article: KnowledgeArticleModel): string | null {
    return article.product?.name ?? null;
  }
}
