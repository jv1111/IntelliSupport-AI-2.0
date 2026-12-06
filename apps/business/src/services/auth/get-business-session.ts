import { cookies } from 'next/headers';

type BusinessSessionUser = {
  id: string;
  username: string;
};

type SessionGraphQLResponse = {
  data?: {
    me?: BusinessSessionUser | null;
  };
  errors?: { message?: string }[];
};

const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_NAME = isProduction
  ? '__Host-intellisupport-session'
  : 'intellisupport-session';

export async function getBusinessSession(): Promise<BusinessSessionUser | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  try {
    const response = await fetch(
      process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${SESSION_COOKIE_NAME}=${sessionToken}`,
        },
        body: JSON.stringify({
          query: 'query BusinessSession { me { id username } }',
        }),
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as SessionGraphQLResponse;

    if (payload.errors?.length) {
      return null;
    }

    return payload.data?.me ?? null;
  } catch {
    return null;
  }
}
