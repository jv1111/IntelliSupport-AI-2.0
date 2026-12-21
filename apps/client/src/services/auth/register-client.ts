'use server';

import {
  getGraphQLErrorMessage,
  requestGraphQL,
} from '@/lib/graphql';
import type {
  ClientAuthActionResult,
  ClientAuthInput,
} from './types';

interface RegisterClientData {
  registerClient?: {
    id?: string;
    username?: string;
  } | null;
}

export async function registerClientAccount(
  input: ClientAuthInput,
): Promise<ClientAuthActionResult> {
  const result = await requestGraphQL<
    RegisterClientData,
    { input: ClientAuthInput }
  >(
    'mutation RegisterClient($input: ClientAuthInput!) { registerClient(input: $input) { id username } }',
    {
      variables: { input },
    },
  );

  if (!result.success) {
    return {
      success: false,
      message:
        result.reason === 'network'
          ? 'Unable to connect to the registration service. Please try again.'
          : 'Unable to complete registration. Please try again.',
    };
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    return {
      success: false,
      message: errorMessage,
    };
  }

  const username = result.payload.data?.registerClient?.username;

  if (!result.response.ok || !username) {
    return {
      success: false,
      message: 'Unable to complete registration. Please try again.',
    };
  }

  return {
    success: true,
  };
}
