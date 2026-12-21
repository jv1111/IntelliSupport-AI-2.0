'use server';

import { requestGraphQL } from '@/lib/graphql';
import {
  clearClientSession,
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

const LOGOUT_ERROR_MESSAGE = 'Unable to log out. Please try again.';

interface LogoutData {
  logoutClient?: boolean;
}

export async function logoutClientAccount() {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    await clearClientSession();

    return {
      success: true as const,
    };
  }

  const result = await requestGraphQL<LogoutData>(
    'mutation ClientLogout { logoutClient }',
    {
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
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
    payload.data?.logoutClient !== true
  ) {
    return {
      success: false as const,
      message: LOGOUT_ERROR_MESSAGE,
    };
  }

  await clearClientSession();

  return {
    success: true as const,
  };
}
