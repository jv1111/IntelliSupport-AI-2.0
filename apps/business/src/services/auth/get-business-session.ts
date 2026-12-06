import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';

type BusinessSessionUser = {
  id: string;
  username: string;
};

type BusinessSessionData = {
  me?: BusinessSessionUser | null;
};

export async function getBusinessSession(): Promise<BusinessSessionUser | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  const result = await requestGraphQL<BusinessSessionData>(
    'query BusinessSession { me { id username } }',
    {
      cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success || !result.response.ok) {
    return null;
  }

  if (result.payload.errors?.length) {
    return null;
  }

  return result.payload.data?.me ?? null;
}
