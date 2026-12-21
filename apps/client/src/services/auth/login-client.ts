'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import { setClientSession } from '@/lib/auth/session-cookie';
import type { ClientAuthActionResult, ClientAuthInput } from './types';

interface LoginClientData {
  loginClient?: {
    user?: {
      id: string;
      username: string;
    };
    expiresAt?: string;
  } | null;
}

export async function loginClientAccount(
  input: ClientAuthInput,
): Promise<ClientAuthActionResult> {
  const result = await requestGraphQL<
    LoginClientData,
    { input: ClientAuthInput }
  >(
    'mutation LoginClient($input: ClientAuthInput!) { loginClient(input: $input) { user { id username } expiresAt } }',
    {
      variables: { input },
    },
  );

  if (!result.success) {
    return {
      success: false,
      message:
        result.reason === 'network'
          ? 'Unable to connect to the authentication service. Please try again.'
          : 'Unable to complete login. Please try again.',
    };
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    return {
      success: false,
      message: errorMessage,
    };
  }

  const login = result.payload.data?.loginClient;

  if (!result.response.ok || !login?.user?.id || !login.expiresAt) {
    return {
      success: false,
      message: 'Unable to complete login. Please try again.',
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
  };
}
