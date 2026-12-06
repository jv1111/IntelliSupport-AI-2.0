'use server';

import { cookies } from 'next/headers';

import { requestGraphQL } from '@/lib/graphql';
import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';

const LOGOUT_ERROR_MESSAGE = 'Unable to log out. Please try again.';

interface LogoutData {
  logout?: boolean;
}

export async function logoutBusinessAccount() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    cookieStore.delete(BUSINESS_SESSION_COOKIE_NAME);

    return {
      success: true as const,
    };
  }

  const result = await requestGraphQL<LogoutData>(
    'mutation BusinessLogout { logout }',
    {
      cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message: LOGOUT_ERROR_MESSAGE,
    };
  }

  const { response, payload } = result;

  if (
    !response.ok ||
    (Array.isArray(payload.errors) && payload.errors.length > 0) ||
    payload.data?.logout !== true
  ) {
    return {
      success: false as const,
      message: LOGOUT_ERROR_MESSAGE,
    };
  }

  cookieStore.delete(BUSINESS_SESSION_COOKIE_NAME);

  return {
    success: true as const,
  };
}
