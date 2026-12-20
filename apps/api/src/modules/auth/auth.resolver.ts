import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthUser } from './models/auth-user.model.js';
import { CompleteGoogleOnboardingInput } from './dto/complete-google-onboarding.input.js';
import { GoogleAuthResult } from './models/google-auth-result.model.js';
import { AuthService } from './auth.service.js';
import { RegisterInput } from './dto/register.input.js';
import { UpdatePasswordInput } from './dto/update-password.input.js';
import { LoginInput } from './dto/login.input.js';
import { RequestPasswordResetInput } from './dto/request-password-reset.input.js';
import { VerifyPasswordResetCodeInput } from './dto/verify-password-reset-code.input.js';
import { ResetPasswordInput } from './dto/reset-password.input.js';
import { LoginResult } from './models/login-result.model.js';
import { PasswordResetRequestResult } from './models/password-reset-request-result.model.js';
import { PasswordResetVerificationResult } from './models/password-reset-verification-result.model.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { getSessionToken, SESSION_COOKIE_NAME } from './session-cookie.js';
import {
  getBusinessUser,
  getOnboardingBusinessUser,
} from './business-session.js';

const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
};

interface AuthGraphQLContext {
  req: Request;
  res: Response;
}

@Resolver(() => AuthUser)
export class AuthResolver {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Mutation(() => AuthUser)
  register(@Args('input') input: RegisterInput): Promise<AuthUser> {
    return this.authService.register(input);
  }

  @Mutation(() => GoogleAuthResult)
  async googleLogin(
    @Args('code', { type: () => String }) code: string,
    @Context() context: AuthGraphQLContext,
  ): Promise<GoogleAuthResult> {
    if (context.req.headers['x-requested-with'] !== 'XmlHttpRequest') {
      throw new UnauthorizedException('Invalid Google authentication request');
    }

    const origin = context.req.headers.origin;

    if (typeof origin !== 'string') {
      throw new UnauthorizedException(
        'Google authentication origin is required',
      );
    }

    const result = await this.authService.googleLogin(code, origin);

    context.res.cookie(SESSION_COOKIE_NAME, result.sessionToken, {
      ...SESSION_COOKIE_OPTIONS,
      expires: result.expiresAt,
    });

    return {
      requiresOnboarding: result.requiresOnboarding,
      expiresAt: result.expiresAt,
    };
  }

  @Query(() => Boolean)
  async myGoogleOnboarding(
    @Context() context: AuthGraphQLContext,
  ): Promise<boolean> {
    await getOnboardingBusinessUser(context.req, this.sessionsService);
    return true;
  }

  @Mutation(() => LoginResult)
  async completeGoogleOnboarding(
    @Args('input') input: CompleteGoogleOnboardingInput,
    @Context() context: AuthGraphQLContext,
  ): Promise<LoginResult> {
    const user = await getOnboardingBusinessUser(
      context.req,
      this.sessionsService,
    );
    const onboardingToken = getSessionToken(context.req);

    if (!onboardingToken) {
      throw new UnauthorizedException('Onboarding authentication required');
    }

    const result = await this.authService.completeGoogleOnboarding(
      user.id,
      onboardingToken,
      input,
    );

    context.res.cookie(SESSION_COOKIE_NAME, result.sessionToken, {
      ...SESSION_COOKIE_OPTIONS,
      expires: result.expiresAt,
    });

    return {
      user: result.user,
      expiresAt: result.expiresAt,
    };
  }

  @Mutation(() => PasswordResetRequestResult)
  requestPasswordReset(
    @Args('input') input: RequestPasswordResetInput,
  ): Promise<PasswordResetRequestResult> {
    return this.authService.requestPasswordReset(input.email);
  }

  @Mutation(() => PasswordResetVerificationResult)
  verifyPasswordResetCode(
    @Args('input') input: VerifyPasswordResetCodeInput,
  ): Promise<PasswordResetVerificationResult> {
    return this.authService.verifyPasswordResetCode(
      input.challengeId,
      input.code,
    );
  }

  @Mutation(() => Boolean)
  async resetPassword(
    @Args('input') input: ResetPasswordInput,
  ): Promise<boolean> {
    const result = await this.authService.resetPassword(input);
    return result.success;
  }

  @Mutation(() => LoginResult)
  async login(
    @Args('input') input: LoginInput,
    @Context() context: AuthGraphQLContext,
  ): Promise<LoginResult> {
    const { user, sessionToken, expiresAt } =
      await this.authService.login(input);

    context.res.cookie(SESSION_COOKIE_NAME, sessionToken, {
      ...SESSION_COOKIE_OPTIONS,
      expires: expiresAt,
    });

    return {
      user,
      expiresAt,
    };
  }

  @Query(() => AuthUser, { nullable: true })
  async me(@Context() context: AuthGraphQLContext): Promise<AuthUser | null> {
    const sessionToken = getSessionToken(context.req);

    if (!sessionToken) {
      return null;
    }

    const user = await this.sessionsService.validate(sessionToken);

    if (!user) {
      context.res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
    }

    return user;
  }

  @Mutation(() => Boolean)
  async updateMyPassword(
    @Args('input') input: UpdatePasswordInput,
    @Context() context: AuthGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);
    return this.authService.updatePassword(user.id, input);
  }

  @Mutation(() => Boolean)
  async logoutAll(@Context() context: AuthGraphQLContext): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.sessionsService.revokeAllForBusiness(user.id);

    context.res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);

    return true;
  }

  @Mutation(() => Boolean)
  async logout(@Context() context: AuthGraphQLContext): Promise<boolean> {
    const sessionToken = getSessionToken(context.req);

    if (sessionToken) {
      await this.sessionsService.revoke(sessionToken);
    }

    context.res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);

    return true;
  }
}
