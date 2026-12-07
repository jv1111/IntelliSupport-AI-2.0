'use server';

import { requestGraphQL } from '@/lib/graphql';

interface RegisterData {
  register?: {
    username?: string;
  } | null;
}

interface RegisterInput {
  username: string;
  storeName: string;
  password: string;
}

export async function registerBusinessAccount(input: RegisterInput) {
  const result = await requestGraphQL<RegisterData, { input: RegisterInput }>(
    'mutation Register($input: RegisterInput!) { register(input: $input) { id username } }',
    {
      variables: { input },
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message:
        result.reason === 'network'
          ? 'Unable to connect to the registration service. Please try again.'
          : 'Unable to complete registration. Please try again.',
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

  const username = payload.data?.register?.username;

  if (!response.ok || !username) {
    return {
      success: false as const,
      message: 'Unable to complete registration. Please try again.',
    };
  }

  return {
    success: true as const,
    username,
  };
}
