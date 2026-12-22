import { UnauthorizedException } from '@nestjs/common';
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
import { getClientSessionToken } from '../client-auth/client-session-cookie.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { getBusinessUser } from '../auth/business-session.js';
import { CreateProductInput } from './dto/create-product.input.js';
import { UpdateProductInput } from './dto/update-product.input.js';
import { ProductModel } from './models/product.model.js';
import { ProductsService } from './products.service.js';
import { ProductImageStorageService } from './product-image-storage.service.js';

interface ProductGraphQLContext {
  req: Request;
}

@Resolver(() => ProductModel)
export class ProductsResolver {
  constructor(
    private readonly productsService: ProductsService,
    private readonly sessionsService: SessionsService,
    private readonly imageStorage: ProductImageStorageService,
  ) {}

  @Query(() => [ProductModel])
  async products(
    @Context() context: ProductGraphQLContext,
    @Args('search', { type: () => String, nullable: true }) search?: string,
  ): Promise<ProductModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.productsService.findAll(user.id, search);
  }

  @Query(() => [ProductModel])
  async storeProducts(
    @Args('slug', { type: () => String }) slug: string,
    @Args('search', { type: () => String, nullable: true }) search?: string,
  ): Promise<ProductModel[]> {
    return this.productsService.findByStoreSlug(slug, search);
  }

  @Query(() => [ProductModel])
  async myBookmarkedProducts(
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel[]> {
    const user = await this.getClientUser(context.req);
    return this.productsService.findBookmarkedByClient(user.id);
  }

  @Query(() => ProductModel)
  async product(
    @Args('id') id: string,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.productsService.findOne(user.id, id);
  }

  @Mutation(() => ProductModel)
  async createProduct(
    @Args('input') input: CreateProductInput,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.productsService.create(user.id, input);
  }

  @Mutation(() => ProductModel)
  async updateProduct(
    @Args('id') id: string,
    @Args('input') input: UpdateProductInput,
    @Context() context: ProductGraphQLContext,
  ): Promise<ProductModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.productsService.update(user.id, id, input);
  }

  @Mutation(() => Boolean)
  async deleteProduct(
    @Args('id') id: string,
    @Context() context: ProductGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    const product = await this.productsService.findOne(user.id, id);
    const deleted = await this.productsService.remove(user.id, id);

    if (deleted && product.imagePath) {
      await this.imageStorage.delete(product.imagePath).catch(() => undefined);
    }

    return deleted;
  }

  @Mutation(() => Boolean)
  async setClientProductBookmark(
    @Args('productId') productId: string,
    @Args('isBookmarked', { type: () => Boolean }) isBookmarked: boolean,
    @Context() context: ProductGraphQLContext,
  ): Promise<boolean> {
    const user = await this.getClientUser(context.req);

    return this.productsService.setBookmarkForClient(
      user.id,
      productId,
      isBookmarked,
    );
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

  @ResolveField(() => String, { nullable: true })
  async imageUrl(@Parent() product: ProductModel): Promise<string | null> {
    if (!product.imagePath) {
      return null;
    }

    return this.imageStorage.getSignedUrl(product.imagePath);
  }
}
