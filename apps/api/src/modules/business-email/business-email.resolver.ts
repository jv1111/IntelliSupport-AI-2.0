import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { AddBusinessEmailInput } from './dto/add-business-email.input.js';
import { UpdateBusinessEmailInput } from './dto/update-business-email.input.js';
import { BusinessEmailModel } from './models/business-email.model.js';
import { BusinessEmailService } from './business-email.service.js';

interface BusinessEmailGraphQLContext {
  req: Request;
}

@Resolver(() => BusinessEmailModel)
export class BusinessEmailResolver {
  constructor(
    private readonly businessEmailService: BusinessEmailService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [BusinessEmailModel])
  async myBusinessEmails(
    @Context() context: BusinessEmailGraphQLContext,
  ): Promise<BusinessEmailModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.findByOwner(user.id);
  }

  @Query(() => Int)
  async businessEmailResendSeconds(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<number> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.getVerificationResendSeconds(
      user.id,
      emailId,
    );
  }

  @Mutation(() => BusinessEmailModel)
  async addBusinessEmail(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('input') input: AddBusinessEmailInput,
  ): Promise<BusinessEmailModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.add(user.id, input);
  }

  @Mutation(() => BusinessEmailModel)
  async updateBusinessEmail(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
    @Args('input') input: UpdateBusinessEmailInput,
  ): Promise<BusinessEmailModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.update(user.id, emailId, input);
  }

  @Mutation(() => BusinessEmailModel)
  async setPrimaryBusinessEmail(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<BusinessEmailModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.setPrimary(user.id, emailId);
  }

  @Mutation(() => Boolean)
  async sendBusinessEmailVerificationCode(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.sendVerificationCode(user.id, emailId);
  }

  @Mutation(() => BusinessEmailModel)
  async verifyBusinessEmail(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
    @Args('code') code: string,
  ): Promise<BusinessEmailModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.verifyCode(user.id, emailId, code);
  }

  @Mutation(() => Boolean)
  async deleteBusinessEmail(
    @Context() context: BusinessEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.businessEmailService.delete(user.id, emailId);
  }
}
