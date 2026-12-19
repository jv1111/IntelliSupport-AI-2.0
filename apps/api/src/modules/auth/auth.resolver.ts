import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { AuthUser } from './models/auth-user.model.js';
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
import { getBusinessUser } from './business-session.js';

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
