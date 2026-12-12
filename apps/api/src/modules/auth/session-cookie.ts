import type { Request } from 'express';

const isProduction = process.env.NODE_ENV === 'production';

export const SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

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
