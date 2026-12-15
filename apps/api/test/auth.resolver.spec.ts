import { createHash } from 'node:crypto';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { AuthResolver } from '../src/modules/auth/auth.resolver.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/services/password.service.js';
import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';

const isProduction = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
};

interface TestContext {
  req: Request;
  res: Response;
}

function createContext(cookieHeader?: string) {
  const cookie = vi.fn();
  const clearCookie = vi.fn();

  const context: TestContext = {
    req: {
      headers: { cookie: cookieHeader },
    } as Request,
    res: {
      cookie,
      clearCookie,
    } as unknown as Response,
  };

  return { context, cookie, clearCookie };
}

describe('AuthResolver', () => {
  const passwordService = new PasswordService();
  const sessionsService = new SessionsService(prisma);
  const authService = new AuthService(prisma, sessionsService, passwordService);
  const resolver = new AuthResolver(authService, sessionsService);

  it('should set an HTTP-only cookie after login without returning the token', async () => {
    const passwordHash = await passwordService.hashPassword('Password123');

    await createBusinessFixture({
      username: 'jeremy',
      passwordHash,
    });

    const { context, cookie } = createContext();

    const result = await resolver.login(
      { username: 'jeremy', password: 'Password123' },
      context,
    );

    expect(result.user).toMatchObject({
      username: 'jeremy',
    });
    expect(result).not.toHaveProperty('sessionToken');

    expect(cookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      expect.any(String),
      expect.objectContaining({
        ...cookieOptions,
        expires: result.expiresAt,
      }),
    );

    const sessionToken = cookie.mock.calls[0]?.[1] as string;
    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const savedSession = await prisma.session.findUnique({
      where: { tokenHash },
    });

    expect(savedSession).not.toBeNull();
    expect(savedSession?.userBusinessId).toBe(result.user.id);
    expect(savedSession?.expiresAt).toEqual(result.expiresAt);
  });

  it('should return the authenticated user for a valid session cookie', async () => {
    const seller = await createBusinessFixture({
      username: 'jeremy',
    });

    const { sessionToken } = await sessionsService.create({
      type: 'business',
      userId: seller.id,
    });

    const { context } = createContext(`${SESSION_COOKIE_NAME}=${sessionToken}`);

    const result = await resolver.me(context);

    expect(result).toEqual({
      id: seller.id,
      username: 'jeremy',
    });
  });

  it('should return null and clear the cookie for an invalid session', async () => {
    const { context, clearCookie } = createContext(
      `${SESSION_COOKIE_NAME}=invalid-token`,
    );

    const result = await resolver.me(context);

    expect(result).toBeNull();
    expect(clearCookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      cookieOptions,
    );
  });

  it('should return null when no session cookie exists', async () => {
    const { context, clearCookie } = createContext();

    const result = await resolver.me(context);

    expect(result).toBeNull();
    expect(clearCookie).not.toHaveBeenCalled();
  });

  it('should revoke the session and clear the cookie on logout', async () => {
    const seller = await createBusinessFixture();

    const { sessionToken } = await sessionsService.create({
      type: 'business',
      userId: seller.id,
    });

    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const { context, clearCookie } = createContext(
      `${SESSION_COOKIE_NAME}=${sessionToken}`,
    );

    const result = await resolver.logout(context);

    expect(result).toBe(true);
    expect(clearCookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      cookieOptions,
    );

    expect(
      await prisma.session.findUnique({
        where: { tokenHash },
      }),
    ).toBeNull();
  });
});
