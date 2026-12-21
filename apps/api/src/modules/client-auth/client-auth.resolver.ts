import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { SessionsService } from '../sessions/sessions.service.js';
import { ClientAuthService } from './client-auth.service.js';
import { ClientAuthInput } from './dto/client-auth.input.js';
import { ClientAuthUser } from './models/client-auth-user.model.js';
import { ClientLoginResult } from './models/client-login-result.model.js';
import {
  clearClientSessionCookie,
  getClientSessionToken,
  setClientSessionCookie,
} from './client-session-cookie.js';

interface ClientAuthGraphQLContext {
  req: Request;
  res: Response;
}

@Resolver(() => ClientAuthUser)
export class ClientAuthResolver {
  constructor(
    private readonly clientAuthService: ClientAuthService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Mutation(() => ClientAuthUser)
  registerClient(
    @Args('input') input: ClientAuthInput,
  ): Promise<ClientAuthUser> {
    return this.clientAuthService.register(input);
  }

  @Mutation(() => ClientLoginResult)
  async loginClient(
    @Args('input') input: ClientAuthInput,
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<ClientLoginResult> {
    const result = await this.clientAuthService.login(input);

    setClientSessionCookie(
      context.res,
      result.sessionToken,
      result.expiresAt,
    );

    return {
      user: result.user,
      expiresAt: result.expiresAt,
    };
  }

  @Query(() => ClientAuthUser, { nullable: true })
  async myClient(
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<ClientAuthUser | null> {
    const sessionToken = getClientSessionToken(context.req);

    if (!sessionToken) {
      return null;
    }

    const user = await this.sessionsService.validateClient(sessionToken);

    if (!user) {
      clearClientSessionCookie(context.res);
    }

    return user;
  }

  @Mutation(() => Boolean)
  async logoutClient(
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<boolean> {
    const sessionToken = getClientSessionToken(context.req);

    if (sessionToken) {
      await this.sessionsService.revoke(sessionToken);
    }

    clearClientSessionCookie(context.res);

    return true;
  }
}
