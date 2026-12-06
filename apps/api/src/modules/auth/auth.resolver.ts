import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { AuthUser } from './models/auth-user.model.js';
import { AuthService } from './auth.service.js';
import { RegisterInput } from './dto/register.input.js';
import { LoginInput } from './dto/login.input.js';
import { LoginResult } from './models/login-result.model.js';
import { SessionsService } from '../sessions/sessions.service.js';

const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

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

function getSessionToken(request: Request): string | null {
  const cookies = request.headers.cookie;

  if (!cookies) {
    return null;
  }

  const prefix = `${SESSION_COOKIE_NAME}=`;

  const cookie = cookies
    .split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));

  return cookie ? cookie.slice(prefix.length) || null : null;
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
  async me(
    @Context() context: AuthGraphQLContext,
  ): Promise<AuthUser | null> {
    const sessionToken = getSessionToken(context.req);

    if (!sessionToken) {
      return null;
    }

    const user = await this.sessionsService.validate(sessionToken);

    if (!user) {
      context.res.clearCookie(
        SESSION_COOKIE_NAME,
        SESSION_COOKIE_OPTIONS,
      );
    }

    return user;
  }

  @Mutation(() => Boolean)
  async logout(
    @Context() context: AuthGraphQLContext,
  ): Promise<boolean> {
    const sessionToken = getSessionToken(context.req);

    if (sessionToken) {
      await this.sessionsService.revoke(sessionToken);
    }

    context.res.clearCookie(
      SESSION_COOKIE_NAME,
      SESSION_COOKIE_OPTIONS,
    );

    return true;
  }
}
