import { cookies } from 'next/headers';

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

export async function getClientSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(CLIENT_SESSION_COOKIE_NAME)?.value ?? null;
}

export async function setClientSession(
  response: Response,
  expiresAtValue: string,
): Promise<boolean> {
  const cookiePair = response.headers.get('set-cookie')?.split(';', 1)[0];

  if (!cookiePair) {
    return false;
  }

  const separatorIndex = cookiePair.indexOf('=');

  if (separatorIndex < 1) {
    return false;
  }

  const cookieName = cookiePair.slice(0, separatorIndex);
  const sessionToken = cookiePair.slice(separatorIndex + 1);
  const expiresAt = new Date(expiresAtValue);

  if (
    cookieName !== CLIENT_SESSION_COOKIE_NAME ||
    !sessionToken ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return false;
  }

  try {
    const cookieStore = await cookies();

    cookieStore.set(CLIENT_SESSION_COOKIE_NAME, sessionToken, {
      ...CLIENT_SESSION_COOKIE_OPTIONS,
      expires: expiresAt,
    });

    return true;
  } catch {
    return false;
  }
}

export async function clearClientSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(CLIENT_SESSION_COOKIE_NAME);
}
