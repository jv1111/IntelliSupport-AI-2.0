import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SessionsService } from '../sessions/sessions.service.js';
import { getSessionToken } from '../auth/session-cookie.js';
import { CreateProductInput } from './dto/create-product.input.js';
import { UpdateProductInput } from './dto/update-product.input.js';
import { ProductModel } from './models/product.model.js';
import { ProductsService } from './products.service.js';

interface ProductGraphQLContext {
  req: Request;
}

@Resolver(() => ProductModel)
export class ProductsResolver {
  constructor(
    private readonly productsService: ProductsService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [ProductModel])
  async products(
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel[]> {
    const user = await this.getBusinessUser(context);
    return this.productsService.findAll(user.id);
  }

  @Query(() => ProductModel)
  async product(
    @Args('id') id: string,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await this.getBusinessUser(context);
    return this.productsService.findOne(user.id, id);
  }

  @Mutation(() => ProductModel)
  async createProduct(
    @Args('input') input: CreateProductInput,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await this.getBusinessUser(context);
    return this.productsService.create(user.id, input);
  }

  @Mutation(() => ProductModel)
  async updateProduct(
    @Args('id') id: string,
    @Args('input') input: UpdateProductInput,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await this.getBusinessUser(context);
    return this.productsService.update(user.id, id, input);
  }

  @Mutation(() => Boolean)
  async deleteProduct(
    @Args('id') id: string,
    @Context() context: ProductGraphQLContext,
  ): Promise<boolean> {
    const user = await this.getBusinessUser(context);
    return this.productsService.remove(user.id, id);
  }

  private async getBusinessUser(context: ProductGraphQLContext) {
    const sessionToken = getSessionToken(context.req);

    if (!sessionToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.sessionsService.validate(sessionToken);

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return user;
  }
}
