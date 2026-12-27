import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { SessionsService } from '../sessions/sessions.service.js';
import { ClientAuthService } from './client-auth.service.js';
import { ClientAuthInput } from './dto/client-auth.input.js';
import { UpdatePasswordInput } from '../auth/dto/update-password.input.js';
import { CompleteGoogleClientOnboardingInput } from './dto/complete-google-client-onboarding.input.js';
import { ClientAuthUser } from './models/client-auth-user.model.js';
import { ClientLoginResult } from './models/client-login-result.model.js';
import { ClientGoogleAuthResult } from './models/client-google-auth-result.model.js';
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

  @Mutation(() => ClientGoogleAuthResult)
  async googleLoginClient(
    @Args('code', { type: () => String }) code: string,
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<ClientGoogleAuthResult> {
    if (context.req.headers['x-requested-with'] !== 'XmlHttpRequest') {
      throw new UnauthorizedException('Invalid Google authentication request');
    }

    const origin = context.req.headers.origin;

    if (typeof origin !== 'string') {
      throw new UnauthorizedException(
        'Google authentication origin is required',
      );
    }

    const result = await this.clientAuthService.googleLogin(code, origin);

    setClientSessionCookie(context.res, result.sessionToken, result.expiresAt);

    return {
      requiresOnboarding: result.requiresOnboarding,
      expiresAt: result.expiresAt,
    };
  }

  @Mutation(() => ClientLoginResult)
  async completeGoogleClientOnboarding(
    @Args('input') input: CompleteGoogleClientOnboardingInput,
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<ClientLoginResult> {
    const onboardingToken = getClientSessionToken(context.req);

    if (!onboardingToken) {
      throw new UnauthorizedException(
        'Client onboarding authentication required',
      );
    }

    const client =
      await this.sessionsService.validateClientOnboarding(onboardingToken);

    if (!client) {
      throw new UnauthorizedException(
        'Client onboarding session is invalid or expired',
      );
    }

    const result = await this.clientAuthService.completeGoogleOnboarding(
      client.id,
      onboardingToken,
      input,
    );

    setClientSessionCookie(context.res, result.sessionToken, result.expiresAt);

    return {
      user: result.user,
      expiresAt: result.expiresAt,
    };
  }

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

    setClientSessionCookie(context.res, result.sessionToken, result.expiresAt);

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

  @Query(() => Boolean)
  async myClientPasswordStatus(
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<boolean> {
    const sessionToken = getClientSessionToken(context.req);

    if (!sessionToken) {
      throw new UnauthorizedException('Client authentication required');
    }

    const client = await this.sessionsService.validateClient(sessionToken);

    if (!client) {
      throw new UnauthorizedException('Client session is invalid or expired');
    }

    return this.clientAuthService.hasPassword(client.id);
  }

  @Mutation(() => Boolean)
  async updateClientPassword(
    @Args('input') input: UpdatePasswordInput,
    @Context() context: ClientAuthGraphQLContext,
  ): Promise<boolean> {
    const sessionToken = getClientSessionToken(context.req);

    if (!sessionToken) {
      throw new UnauthorizedException('Client authentication required');
    }

    const client = await this.sessionsService.validateClient(sessionToken);

    if (!client) {
      throw new UnauthorizedException('Client session is invalid or expired');
    }

    return this.clientAuthService.updatePassword(client.id, input);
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
