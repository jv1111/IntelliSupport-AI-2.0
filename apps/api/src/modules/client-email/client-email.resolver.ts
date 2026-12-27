import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SessionsService } from '../sessions/sessions.service.js';
import { getClientSessionToken } from '../client-auth/client-session-cookie.js';
import { AddClientEmailInput } from './dto/add-client-email.input.js';
import { UpdateClientEmailInput } from './dto/update-client-email.input.js';
import { ClientEmailModel } from './models/client-email.model.js';
import { ClientEmailService } from './client-email.service.js';

interface ClientEmailGraphQLContext {
  req: Request;
}

@Resolver(() => ClientEmailModel)
export class ClientEmailResolver {
  constructor(
    private readonly clientEmailService: ClientEmailService,
    private readonly sessionsService: SessionsService,
  ) {}

  private async getClient(context: ClientEmailGraphQLContext) {
    const sessionToken = getClientSessionToken(context.req);

    if (!sessionToken) {
      throw new UnauthorizedException('Client authentication required.');
    }

    const client = await this.sessionsService.validateClient(sessionToken);

    if (!client) {
      throw new UnauthorizedException('Client session is invalid or expired.');
    }

    return client;
  }

  @Query(() => [ClientEmailModel])
  async myClientEmails(
    @Context() context: ClientEmailGraphQLContext,
  ): Promise<ClientEmailModel[]> {
    const client = await this.getClient(context);

    return this.clientEmailService.findByOwner(client.id);
  }

  @Query(() => Int)
  async clientEmailResendSeconds(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<number> {
    const client = await this.getClient(context);

    return this.clientEmailService.getVerificationResendSeconds(
      client.id,
      emailId,
    );
  }

  @Mutation(() => ClientEmailModel)
  async addClientEmail(
    @Context() context: ClientEmailGraphQLContext,
    @Args('input') input: AddClientEmailInput,
  ): Promise<ClientEmailModel> {
    const client = await this.getClient(context);

    return this.clientEmailService.add(client.id, input);
  }

  @Mutation(() => ClientEmailModel)
  async updateClientEmail(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
    @Args('input') input: UpdateClientEmailInput,
  ): Promise<ClientEmailModel> {
    const client = await this.getClient(context);

    return this.clientEmailService.update(client.id, emailId, input);
  }

  @Mutation(() => ClientEmailModel)
  async setPrimaryClientEmail(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<ClientEmailModel> {
    const client = await this.getClient(context);

    return this.clientEmailService.setPrimary(client.id, emailId);
  }

  @Mutation(() => Boolean)
  async sendClientEmailVerificationCode(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<boolean> {
    const client = await this.getClient(context);

    return this.clientEmailService.sendVerificationCode(client.id, emailId);
  }

  @Mutation(() => ClientEmailModel)
  async verifyClientEmail(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
    @Args('code') code: string,
  ): Promise<ClientEmailModel> {
    const client = await this.getClient(context);

    return this.clientEmailService.verifyCode(client.id, emailId, code);
  }

  @Mutation(() => Boolean)
  async deleteClientEmail(
    @Context() context: ClientEmailGraphQLContext,
    @Args('emailId') emailId: string,
  ): Promise<boolean> {
    const client = await this.getClient(context);

    return this.clientEmailService.delete(client.id, emailId);
  }
}
