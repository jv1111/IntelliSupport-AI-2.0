import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';

interface GoogleOnboardingSessionData {
  myGoogleOnboarding?: boolean;
}

export async function getGoogleOnboardingSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return false;
  }

  const result = await requestGraphQL<GoogleOnboardingSessionData>(
    'query GoogleOnboardingSession { myGoogleOnboarding }',
    {
      cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success || !result.response.ok) {
    return false;
  }

  if (result.payload.errors?.length) {
    return false;
  }

  return result.payload.data?.myGoogleOnboarding === true;
}
