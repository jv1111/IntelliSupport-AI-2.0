'use server';

import { headers } from 'next/headers';
import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import { setClientSession } from '@/lib/auth/session-cookie';
import type { ClientGoogleAuthActionResult } from './types';

interface GoogleLoginClientData {
  googleLoginClient?: {
    requiresOnboarding: boolean;
    expiresAt: string;
  } | null;
}

export async function googleLoginClientAccount(
  code: string,
): Promise<ClientGoogleAuthActionResult> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');

  if (!origin) {
    return {
      success: false,
      message: 'Unable to verify the authentication origin.',
    };
  }

  const result = await requestGraphQL<GoogleLoginClientData, { code: string }>(
    'mutation GoogleLoginClient($code: String!) { googleLoginClient(code: $code) { requiresOnboarding expiresAt } }',
    {
      variables: { code },
      headers: {
        Origin: origin,
        'X-Requested-With': 'XmlHttpRequest',
      },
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

  const login = result.payload.data?.googleLoginClient;

  if (!result.response.ok || !login?.expiresAt) {
    return {
      success: false,
      message: 'Unable to complete Google authentication. Please try again.',
    };
  }

  const sessionCreated = await setClientSession(
    result.response,
    login.expiresAt,
  );

  if (!sessionCreated) {
    return {
      success: false,
      message: 'Unable to establish a session. Please try again.',
    };
  }

  return {
    success: true,
    requiresOnboarding: login.requiresOnboarding,
  };
}
