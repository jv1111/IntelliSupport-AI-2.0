'use server';

import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import {
  BUSINESS_SESSION_COOKIE_NAME,
  BUSINESS_SESSION_COOKIE_OPTIONS,
} from '@/lib/auth/session-cookie';

interface LoginData {
  login?: {
    user?: {
      id: string;
      username: string;
    };
    expiresAt?: string;
  } | null;
}

interface LoginInput {
  username: string;
  password: string;
}

export async function loginBusinessAccount(input: LoginInput) {
  const result = await requestGraphQL<LoginData, { input: LoginInput }>(
    'mutation Login($input: LoginInput!) { login(input: $input) { user { id username } expiresAt } }',
    {
      variables: { input },
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message:
        result.reason === 'network'
          ? 'Unable to connect to the authentication service. Please try again.'
          : 'Unable to complete login. Please try again.',
    };
  }

  const { response, payload } = result;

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
    cookieName !== BUSINESS_SESSION_COOKIE_NAME ||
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

    cookieStore.set(BUSINESS_SESSION_COOKIE_NAME, sessionToken, {
      ...BUSINESS_SESSION_COOKIE_OPTIONS,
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
