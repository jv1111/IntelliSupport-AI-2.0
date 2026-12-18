'use server';

import { requestBusinessGraphQL } from '../business-graphql';

interface UpdateMyPasswordData {
  updateMyPassword: boolean;
}

interface UpdatePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export async function updateBusinessPassword(
  currentPassword: string,
  newPassword: string,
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
        currentPassword,
        newPassword,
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
