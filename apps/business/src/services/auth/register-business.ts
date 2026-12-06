'use server';

type RegisterGraphQLResponse = {
  data?: {
    register?: {
      username?: string;
    } | null;
  };
  errors?: { message?: string }[];
};

export async function registerBusinessAccount(input: {
  username: string;
  password: string;
}) {
  let response: Response;

  try {
    response = await fetch(
      process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query:
            'mutation Register($input: RegisterInput!) { register(input: $input) { id username } }',
          variables: { input },
        }),
        cache: 'no-store',
      },
    );
  } catch {
    return {
      success: false as const,
      message:
        'Unable to connect to the registration service. Please try again.',
    };
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    return {
      success: false as const,
      message: 'Unable to complete registration. Please try again.',
    };
  }

  if (typeof result !== 'object' || result === null) {
    return {
      success: false as const,
      message: 'Unable to complete registration. Please try again.',
    };
  }

  const payload = result as RegisterGraphQLResponse;
  const errors = (Array.isArray(payload.errors) ? payload.errors : [])
    .map((error) => error.message)
    .filter((message): message is string => Boolean(message));

  if (errors.length) {
    return { success: false as const, message: errors.join(' ') };
  }

  const username = payload.data?.register?.username;

  if (!response.ok || !username) {
    return {
      success: false as const,
      message: 'Unable to complete registration. Please try again.',
    };
  }

  return { success: true as const, username };
}
