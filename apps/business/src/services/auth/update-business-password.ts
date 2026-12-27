'use server';

import { requestBusinessGraphQL } from '../business-graphql';

interface PasswordStatusData {
  myPasswordStatus: boolean;
}

interface UpdateMyPasswordData {
  updateMyPassword: boolean;
}

interface UpdatePasswordInput {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}

export async function getBusinessPasswordStatus(): Promise<boolean> {
  const result = await requestBusinessGraphQL<
    PasswordStatusData,
    Record<string, never>
  >(
    `query MyPasswordStatus {
      myPasswordStatus
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.myPasswordStatus;
}

export async function updateBusinessPassword(
  currentPassword: string | undefined,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  const result = await requestBusinessGraphQL<
    UpdateMyPasswordData,
    { input: UpdatePasswordInput }
  >(
    `mutation UpdateMyPassword($input: UpdatePasswordInput!) {
      updateMyPassword(input: $input)
    }`,
    {
      input: {
        ...(currentPassword !== undefined ? { currentPassword } : {}),
        newPassword,
        confirmPassword,
      },
    },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  if (!result.data.updateMyPassword) {
    throw new Error('Unable to update your password. Please try again.');
  }
}
