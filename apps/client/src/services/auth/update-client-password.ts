'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

interface PasswordStatusData {
  myClientPasswordStatus?: boolean;
}

interface UpdateClientPasswordData {
  updateClientPassword?: boolean;
}

interface UpdatePasswordInput {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}

export async function getClientPasswordStatus(): Promise<boolean> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<PasswordStatusData>(
    `query MyClientPasswordStatus {
      myClientPasswordStatus
    }`,
    {
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the client service. Please try again.'
        : 'Unable to load password information. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (
    !result.response.ok ||
    typeof result.payload.data?.myClientPasswordStatus !== 'boolean'
  ) {
    throw new Error('Unable to load password information. Please try again.');
  }

  return result.payload.data.myClientPasswordStatus;
}

export async function updateClientPassword(
  currentPassword: string | undefined,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const input: UpdatePasswordInput = {
    ...(currentPassword !== undefined ? { currentPassword } : {}),
    newPassword,
    confirmPassword,
  };

  const result = await requestGraphQL<
    UpdateClientPasswordData,
    { input: UpdatePasswordInput }
  >(
    `mutation UpdateClientPassword($input: UpdatePasswordInput!) {
      updateClientPassword(input: $input)
    }`,
    {
      variables: { input },
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the client service. Please try again.'
        : 'Unable to update your password. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (
    !result.response.ok ||
    result.payload.data?.updateClientPassword !== true
  ) {
    throw new Error('Unable to update your password. Please try again.');
  }
}
