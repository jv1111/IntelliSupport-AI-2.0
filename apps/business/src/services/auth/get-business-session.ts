import { cache } from 'react';
import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';

type BusinessSessionUser = {
  id: string;
  username: string;
};

type BusinessSessionData = {
  me?: BusinessSessionUser | null;
  myStore?: { name: string } | null;
  myGoogleOnboarding?: boolean;
};

export const getBusinessSessionData = cache(
  async (includeStore: boolean, includeGoogleOnboarding: boolean) => {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;

    if (!sessionToken) {
      return null;
    }

    const query = includeStore
      ? includeGoogleOnboarding
        ? 'query BusinessSession { me { id username } myStore { name } myGoogleOnboarding }'
        : 'query BusinessSession { me { id username } myStore { name } }'
      : includeGoogleOnboarding
        ? 'query BusinessSession { me { id username } myGoogleOnboarding }'
        : 'query BusinessSession { me { id username } }';

    return requestGraphQL<BusinessSessionData>(query, {
      cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
    });
  },
);

export async function getBusinessSession({
  includeStore = false,
  includeGoogleOnboarding = false,
}: {
  includeStore?: boolean;
  includeGoogleOnboarding?: boolean;
} = {}): Promise<(BusinessSessionUser & { storeName?: string | null }) | null> {
  const result = await getBusinessSessionData(
    includeStore,
    includeGoogleOnboarding,
  );

  if (!result || !result.success || !result.response.ok) {
    return null;
  }

  if (
    !includeStore &&
    !includeGoogleOnboarding &&
    result.payload.errors?.length
  ) {
    return null;
  }

  const user = result.payload.data?.me;

  if (!user) {
    return null;
  }

  if (!includeStore) {
    return user;
  }

  return {
    ...user,
    storeName: result.payload.data?.myStore?.name ?? null,
  };
}
