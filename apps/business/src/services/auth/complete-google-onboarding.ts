'use server';

import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import {
  BUSINESS_SESSION_COOKIE_NAME,
  BUSINESS_SESSION_COOKIE_OPTIONS,
} from '@/lib/auth/session-cookie';

export interface GoogleOnboardingInput {
  username: string;
  storeName: string;
}

interface CompleteGoogleOnboardingData {
  completeGoogleOnboarding?: {
    user?: {
      id: string;
      username: string;
    };
    expiresAt?: string;
  } | null;
}

export async function completeGoogleOnboardingBusinessAccount(
  input: GoogleOnboardingInput,
) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return {
      success: false as const,
      message: 'Your onboarding session has expired. Please sign in again.',
    };
  }

  const result = await requestGraphQL<
    CompleteGoogleOnboardingData,
    { input: GoogleOnboardingInput }
  >(
    'mutation CompleteGoogleOnboarding($input: CompleteGoogleOnboardingInput!) { completeGoogleOnboarding(input: $input) { user { id username } expiresAt } }',
    {
      variables: { input },
      cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message:
        'Unable to connect to the authentication service. Please try again.',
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

  const completion = payload.data?.completeGoogleOnboarding;

  if (
    !response.ok ||
    !completion?.user?.id ||
    !completion.user.username ||
    !completion.expiresAt
  ) {
    return {
      success: false as const,
      message: 'Unable to complete your business setup. Please try again.',
    };
  }

  const cookiePair = response.headers.get('set-cookie')?.split(';', 1)[0];

  if (!cookiePair) {
    return {
      success: false as const,
      message: 'Unable to establish your business session. Please try again.',
    };
  }

  const separatorIndex = cookiePair.indexOf('=');

  if (separatorIndex < 1) {
    return {
      success: false as const,
      message: 'Unable to establish your business session. Please try again.',
    };
  }

  const cookieName = cookiePair.slice(0, separatorIndex);
  const newSessionToken = cookiePair.slice(separatorIndex + 1);
  const expiresAt = new Date(completion.expiresAt);

  if (
    cookieName !== BUSINESS_SESSION_COOKIE_NAME ||
    !newSessionToken ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return {
      success: false as const,
      message: 'Unable to establish your business session. Please try again.',
    };
  }

  try {
    cookieStore.set(BUSINESS_SESSION_COOKIE_NAME, newSessionToken, {
      ...BUSINESS_SESSION_COOKIE_OPTIONS,
      expires: expiresAt,
    });
  } catch {
    return {
      success: false as const,
      message: 'Unable to establish your business session. Please try again.',
    };
  }

  return {
    success: true as const,
  };
}
