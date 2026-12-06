'use server';

import { cookies } from 'next/headers';

type LoginGraphQLResponse = {
  data?: {
    login?: {
      user?: {
        id: string;
        username: string;
      };
      expiresAt?: string;
    } | null;
  };
  errors?: { message?: string }[];
};

const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

export async function loginBusinessAccount(input: {
  username: string;
  password: string;
}) {
  let response: Response;

  try {
    response = await fetch(
      process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query:
            'mutation Login($input: LoginInput!) { login(input: $input) { user { id username } expiresAt } }',
          variables: { input },
        }),
        cache: 'no-store',
      },
    );
  } catch {
    return {
      success: false as const,
      message:
        'Unable to connect to the authentication service. Please try again.',
    };
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    return {
      success: false as const,
      message: 'Unable to complete login. Please try again.',
    };
  }

  if (typeof result !== 'object' || result === null) {
    return {
      success: false as const,
      message: 'Unable to complete login. Please try again.',
    };
  }

  const payload = result as LoginGraphQLResponse;
  const errors = (Array.isArray(payload.errors) ? payload.errors : [])
    .map((error) => error.message)
    .filter((message): message is string => Boolean(message));

  if (errors.length) {
    return {
      success: false as const,
      message: errors.join(' '),
    };
  }

  const login = payload.data?.login;

  if (!response.ok || !login?.user?.id || !login.expiresAt) {
    return {
      success: false as const,
      message: 'Unable to complete login. Please try again.',
    };
  }

  const cookiePair = response.headers.get('set-cookie')?.split(';', 1)[0];

  if (!cookiePair) {
    return {
      success: false as const,
      message: 'Unable to establish a session. Please try again.',
    };
  }

  const separatorIndex = cookiePair.indexOf('=');

  if (separatorIndex < 1) {
    return {
      success: false as const,
      message: 'Unable to establish a session. Please try again.',
    };
  }

  const cookieName = cookiePair.slice(0, separatorIndex);
  const sessionToken = cookiePair.slice(separatorIndex + 1);
  const expiresAt = new Date(login.expiresAt);

  if (
    cookieName !== SESSION_COOKIE_NAME ||
    !sessionToken ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return {
      success: false as const,
      message: 'Unable to establish a session. Please try again.',
    };
  }

  try {
    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });
  } catch {
    return {
      success: false as const,
      message: 'Unable to establish a session. Please try again.',
    };
  }

  return {
    success: true as const,
  };
}
