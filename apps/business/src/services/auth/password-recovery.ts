'use server';

import { requestGraphQL } from '@/lib/graphql';
import type { ResetPasswordValues } from '@intellisupport/validations/auth';

interface RequestPasswordResetData {
  requestPasswordReset?: {
    challengeId: string;
    message: string;
    resendSeconds: number;
  } | null;
}

interface VerifyPasswordResetData {
  verifyPasswordResetCode?: {
    token: string;
    expiresAt: string;
  } | null;
}

interface ResetPasswordData {
  resetPassword?: boolean;
}

interface ResetPasswordInput extends ResetPasswordValues {
  token: string;
}

function getGraphQLErrorMessage(
  errors: Array<{ message?: string }> | undefined,
): string | undefined {
  const messages = (Array.isArray(errors) ? errors : [])
    .map((error) => error.message)
    .filter((message): message is string => Boolean(message));

  return messages.length ? messages.join(' ') : undefined;
}

function getRequestErrorMessage(reason: 'network' | 'invalid-response') {
  return reason === 'network'
    ? 'Unable to connect to the authentication service. Please try again.'
    : 'Unable to complete the request. Please try again.';
}

export async function requestPasswordReset(email: string) {
  const result = await requestGraphQL<
    RequestPasswordResetData,
    { input: { email: string } }
  >(
    `mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
      requestPasswordReset(input: $input) {
        challengeId
        message
        resendSeconds
      }
    }`,
    {
      variables: {
        input: { email },
      },
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message: getRequestErrorMessage(result.reason),
    };
  }

  const { response, payload } = result;
  const errorMessage = getGraphQLErrorMessage(payload.errors);

  if (errorMessage) {
    return {
      success: false as const,
      message: errorMessage,
    };
  }

  const data = payload.data?.requestPasswordReset;

  if (
    !response.ok ||
    !data?.challengeId ||
    typeof data.message !== 'string' ||
    typeof data.resendSeconds !== 'number'
  ) {
    return {
      success: false as const,
      message:
        'Unable to complete the password reset request. Please try again.',
    };
  }

  return {
    success: true as const,
    data,
  };
}

export async function verifyPasswordReset(challengeId: string, code: string) {
  const result = await requestGraphQL<
    VerifyPasswordResetData,
    { input: { challengeId: string; code: string } }
  >(
    `mutation VerifyPasswordResetCode($input: VerifyPasswordResetCodeInput!) {
      verifyPasswordResetCode(input: $input) {
        token
        expiresAt
      }
    }`,
    {
      variables: {
        input: {
          challengeId,
          code,
        },
      },
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message: getRequestErrorMessage(result.reason),
    };
  }

  const { response, payload } = result;
  const errorMessage = getGraphQLErrorMessage(payload.errors);

  if (errorMessage) {
    return {
      success: false as const,
      message: errorMessage,
    };
  }

  const data = payload.data?.verifyPasswordResetCode;

  if (!response.ok || !data?.token || !data.expiresAt) {
    return {
      success: false as const,
      message: 'Unable to verify the code. Please try again.',
    };
  }

  return {
    success: true as const,
    data,
  };
}

export async function resetBusinessPassword(
  token: string,
  values: ResetPasswordValues,
) {
  const input: ResetPasswordInput = {
    token,
    ...values,
  };

  const result = await requestGraphQL<
    ResetPasswordData,
    { input: ResetPasswordInput }
  >(
    `mutation ResetPassword($input: ResetPasswordInput!) {
      resetPassword(input: $input)
    }`,
    {
      variables: { input },
    },
  );

  if (!result.success) {
    return {
      success: false as const,
      message: getRequestErrorMessage(result.reason),
    };
  }

  const { response, payload } = result;
  const errorMessage = getGraphQLErrorMessage(payload.errors);

  if (errorMessage) {
    return {
      success: false as const,
      message: errorMessage,
    };
  }

  if (!response.ok || payload.data?.resetPassword !== true) {
    return {
      success: false as const,
      message: 'Unable to reset your password. Please try again.',
    };
  }

  return {
    success: true as const,
    data: { success: true as const },
  };
}
