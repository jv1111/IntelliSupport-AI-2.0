'use server';

import { cookies } from 'next/headers';

import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';
import { requestBusinessGraphQL } from '../business-graphql';

interface LogoutAllData {
  logoutAll: boolean;
}

export async function logoutAllBusinessSessions(): Promise<void> {
  const result = await requestBusinessGraphQL<
    LogoutAllData,
    Record<string, never>
  >(
    `mutation LogoutAllBusinessSessions {
      logoutAll
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  if (!result.data.logoutAll) {
    throw new Error('Unable to log out of all devices. Please try again.');
  }

  const cookieStore = await cookies();
  cookieStore.delete(BUSINESS_SESSION_COOKIE_NAME);
}
