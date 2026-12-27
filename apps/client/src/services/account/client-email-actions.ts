'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';
import type { ClientEmail } from './types';

interface MyClientEmailsData {
  myClientEmails?: ClientEmail[] | null;
}

interface ClientEmailData {
  addClientEmail?: ClientEmail | null;
  updateClientEmail?: ClientEmail | null;
  setPrimaryClientEmail?: ClientEmail | null;
  verifyClientEmail?: ClientEmail | null;
}

interface DeleteClientEmailData {
  deleteClientEmail?: boolean;
}

interface SendClientEmailVerificationCodeData {
  sendClientEmailVerificationCode?: boolean;
}

interface ClientEmailResendSecondsData {
  clientEmailResendSeconds?: number;
}

async function requestClientAccount<TData, TVariables>(
  query: string,
  variables: TVariables,
): Promise<TData> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<TData, TVariables>(query, {
    variables,
    cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
  });

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the client service. Please try again.'
        : 'Unable to complete the account request. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (!result.response.ok || !result.payload.data) {
    throw new Error(
      'Unable to complete the account request. Please try again.',
    );
  }

  return result.payload.data;
}

const CLIENT_EMAIL_FIELDS = `
  id
  email
  isPrimary
  verifiedAt
  replacesEmailId
  createdAt
  updatedAt
`;

export async function getMyClientEmails(): Promise<ClientEmail[]> {
  const data = await requestClientAccount<
    MyClientEmailsData,
    Record<string, never>
  >(
    `query MyClientEmails {
      myClientEmails {
        ${CLIENT_EMAIL_FIELDS}
      }
    }`,
    {},
  );

  if (!Array.isArray(data.myClientEmails)) {
    throw new Error('Unable to load email addresses.');
  }

  return data.myClientEmails;
}

export async function addClientEmail(email: string): Promise<ClientEmail> {
  const data = await requestClientAccount<
    ClientEmailData,
    { input: { email: string } }
  >(
    `mutation AddClientEmail($input: AddClientEmailInput!) {
      addClientEmail(input: $input) {
        ${CLIENT_EMAIL_FIELDS}
      }
    }`,
    { input: { email } },
  );

  if (!data.addClientEmail) {
    throw new Error('Unable to add email address.');
  }

  return data.addClientEmail;
}

export async function updateClientEmail(
  emailId: string,
  email: string,
): Promise<ClientEmail> {
  const data = await requestClientAccount<
    ClientEmailData,
    { emailId: string; input: { email: string } }
  >(
    `mutation UpdateClientEmail(
      $emailId: String!,
      $input: UpdateClientEmailInput!
    ) {
      updateClientEmail(emailId: $emailId, input: $input) {
        ${CLIENT_EMAIL_FIELDS}
      }
    }`,
    { emailId, input: { email } },
  );

  if (!data.updateClientEmail) {
    throw new Error('Unable to update email address.');
  }

  return data.updateClientEmail;
}

export async function setPrimaryClientEmail(
  emailId: string,
): Promise<ClientEmail> {
  const data = await requestClientAccount<ClientEmailData, { emailId: string }>(
    `mutation SetPrimaryClientEmail($emailId: String!) {
      setPrimaryClientEmail(emailId: $emailId) {
        ${CLIENT_EMAIL_FIELDS}
      }
    }`,
    { emailId },
  );

  if (!data.setPrimaryClientEmail) {
    throw new Error('Unable to update primary email.');
  }

  return data.setPrimaryClientEmail;
}

export async function sendClientEmailVerificationCode(
  emailId: string,
): Promise<boolean> {
  const data = await requestClientAccount<
    SendClientEmailVerificationCodeData,
    { emailId: string }
  >(
    `mutation SendClientEmailVerificationCode($emailId: String!) {
      sendClientEmailVerificationCode(emailId: $emailId)
    }`,
    { emailId },
  );

  if (data.sendClientEmailVerificationCode !== true) {
    throw new Error('Unable to send verification code.');
  }

  return true;
}

export async function getClientEmailResendSeconds(
  emailId: string,
): Promise<number> {
  const data = await requestClientAccount<
    ClientEmailResendSecondsData,
    { emailId: string }
  >(
    `query ClientEmailResendSeconds($emailId: String!) {
      clientEmailResendSeconds(emailId: $emailId)
    }`,
    { emailId },
  );

  if (typeof data.clientEmailResendSeconds !== 'number') {
    throw new Error('Unable to load verification resend time.');
  }

  return data.clientEmailResendSeconds;
}

export async function verifyClientEmail(
  emailId: string,
  code: string,
): Promise<ClientEmail> {
  const data = await requestClientAccount<
    ClientEmailData,
    { emailId: string; code: string }
  >(
    `mutation VerifyClientEmail($emailId: String!, $code: String!) {
      verifyClientEmail(emailId: $emailId, code: $code) {
        ${CLIENT_EMAIL_FIELDS}
      }
    }`,
    { emailId, code },
  );

  if (!data.verifyClientEmail) {
    throw new Error('Unable to verify email address.');
  }

  return data.verifyClientEmail;
}

export async function deleteClientEmail(emailId: string): Promise<void> {
  const data = await requestClientAccount<
    DeleteClientEmailData,
    { emailId: string }
  >(
    `mutation DeleteClientEmail($emailId: String!) {
      deleteClientEmail(emailId: $emailId)
    }`,
    { emailId },
  );

  if (data.deleteClientEmail !== true) {
    throw new Error('Unable to delete email address.');
  }
}
