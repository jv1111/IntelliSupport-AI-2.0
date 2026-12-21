import type { Request, Response } from 'express';

const isProduction = process.env.NODE_ENV === 'production';

export const CLIENT_SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-client-session'
  : 'intellisupport-client-session';

export const CLIENT_SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
};

export function getClientSessionToken(request: Request): string | null {
  const cookies = request.headers.cookie;

  if (!cookies) {
    return null;
  }

  const prefix = `${CLIENT_SESSION_COOKIE_NAME}=`;
  const cookie = cookies
    .split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));

  return cookie ? cookie.slice(prefix.length) || null : null;
}

export function setClientSessionCookie(
  response: Response,
  sessionToken: string,
  expiresAt: Date,
): void {
  response.cookie(CLIENT_SESSION_COOKIE_NAME, sessionToken, {
    ...CLIENT_SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
  });
}

export function clearClientSessionCookie(response: Response): void {
  response.clearCookie(
    CLIENT_SESSION_COOKIE_NAME,
    CLIENT_SESSION_COOKIE_OPTIONS,
  );
}
