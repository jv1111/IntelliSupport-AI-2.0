import type { Request, Response } from 'express';

const isProduction = process.env.NODE_ENV === 'production';

export const SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
};

export function getSessionToken(request: Request): string | null {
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

export function setSessionCookie(
  response: Response,
  sessionToken: string,
  expiresAt: Date,
): void {
  response.cookie(SESSION_COOKIE_NAME, sessionToken, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
}
