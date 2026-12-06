import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthResolver } from '../src/modules/auth/auth.resolver.js';
import type { AuthService } from '../src/modules/auth/auth.service.js';
import type { SessionsService } from '../src/modules/sessions/sessions.service.js';

const isProduction = process.env.NODE_ENV === 'production';

const cookieName = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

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
  const login = vi.fn<AuthService['login']>();
  const validate = vi.fn<SessionsService['validate']>();
  const revoke = vi.fn<SessionsService['revoke']>();

  const resolver = new AuthResolver(
    { login } as unknown as AuthService,
    { validate, revoke } as unknown as SessionsService,
  );

  beforeEach(() => {
    login.mockReset();
    validate.mockReset();
    revoke.mockReset();
  });

  it('should set an HTTP-only cookie after login without returning the token', async () => {
    const user = {
      id: 'business-id',
      username: 'jeremy',
    };
    const sessionToken = 'session-token';
    const expiresAt = new Date(Date.now() + 60_000);
    const { context, cookie } = createContext();

    login.mockResolvedValue({
      user,
      sessionToken,
      expiresAt,
    });

    const result = await resolver.login(
      { username: 'jeremy', password: 'Password123' },
      context,
    );

    expect(result).toEqual({ user, expiresAt });
    expect(result).not.toHaveProperty('sessionToken');

    expect(cookie).toHaveBeenCalledWith(
      cookieName,
      sessionToken,
      expect.objectContaining({
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path: '/',
        expires: expiresAt,
      }),
    );
  });

  it('should return the authenticated user for a valid session cookie', async () => {
    const user = {
      id: 'business-id',
      username: 'jeremy',
    };
    const { context } = createContext(
      'other=value; intellisupport-session=session-token',
    );

    validate.mockResolvedValue(user);

    const result = await resolver.me(context);

    expect(result).toEqual(user);
    expect(validate).toHaveBeenCalledWith('session-token');
  });

  it('should return null and clear the cookie for an invalid session', async () => {
    const { context, clearCookie } = createContext(
      'intellisupport-session=invalid-token',
    );

    validate.mockResolvedValue(null);

    const result = await resolver.me(context);

    expect(result).toBeNull();
    expect(clearCookie).toHaveBeenCalledWith(
      cookieName,
      expect.objectContaining({
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });

  it('should return null when no session cookie exists', async () => {
    const { context } = createContext();

    const result = await resolver.me(context);

    expect(result).toBeNull();
    expect(validate).not.toHaveBeenCalled();
  });

  it('should revoke the session and clear the cookie on logout', async () => {
    const { context, clearCookie } = createContext(
      'intellisupport-session=session-token',
    );

    revoke.mockResolvedValue(undefined);

    const result = await resolver.logout(context);

    expect(result).toBe(true);
    expect(revoke).toHaveBeenCalledWith('session-token');
    expect(clearCookie).toHaveBeenCalledWith(
      cookieName,
      expect.objectContaining({
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });
});
