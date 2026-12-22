'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
  setClientSession,
} from '@/lib/auth/session-cookie';
import type {
  ClientAuthActionResult,
  CompleteGoogleClientOnboardingInput,
} from './types';

interface CompleteGoogleClientOnboardingData {
  completeGoogleClientOnboarding?: {
    user?: {
      id: string;
      username: string;
    };
    expiresAt?: string;
  } | null;
}

export async function completeGoogleOnboardingClientAccount(
  input: CompleteGoogleClientOnboardingInput,
): Promise<ClientAuthActionResult> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    return {
      success: false,
      message: 'Your onboarding session has expired. Please sign in again.',
    };
  }

  const result = await requestGraphQL<
    CompleteGoogleClientOnboardingData,
    { input: CompleteGoogleClientOnboardingInput }
  >(
    'mutation CompleteGoogleClientOnboarding($input: CompleteGoogleClientOnboardingInput!) { completeGoogleClientOnboarding(input: $input) { user { id username } expiresAt } }',
    {
      variables: { input },
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    return {
      success: false,
      message:
        'Unable to connect to the authentication service. Please try again.',
    };
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    return {
      success: false,
      message: errorMessage,
    };
  }

  const completion = result.payload.data?.completeGoogleClientOnboarding;

  if (
    !result.response.ok ||
    !completion?.user?.id ||
    !completion.user.username ||
    !completion.expiresAt
  ) {
    return {
      success: false,
      message: 'Unable to complete your account setup. Please try again.',
    };
  }

  const sessionCreated = await setClientSession(
    result.response,
    completion.expiresAt,
  );

  if (!sessionCreated) {
    return {
      success: false,
      message: 'Unable to establish your session. Please try again.',
    };
  }

  return {
    success: true,
  };
}
