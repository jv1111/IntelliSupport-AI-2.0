'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import type {
  BusinessEmail,
  BusinessEmailActionResult,
  BusinessEmailInput,
} from './types';

interface MyBusinessEmailsData {
  myBusinessEmails: BusinessEmail[];
}

interface BusinessEmailData {
  addBusinessEmail: BusinessEmail;
  updateBusinessEmail: BusinessEmail;
  setPrimaryBusinessEmail: BusinessEmail;
}

interface DeleteBusinessEmailData {
  deleteBusinessEmail: boolean;
}

interface SendBusinessEmailVerificationCodeData {
  sendBusinessEmailVerificationCode: boolean;
}

interface VerifyBusinessEmailData {
  verifyBusinessEmail: BusinessEmail;
}

interface BusinessEmailResendSecondsData {
  businessEmailResendSeconds: number;
}

const BUSINESS_EMAIL_FIELDS = `
  id
  email
  isPrimary
  verifiedAt
  createdAt
  updatedAt
  replacesEmailId
`;

export async function getMyBusinessEmails(): Promise<BusinessEmail[]> {
  const result = await requestBusinessGraphQL<
    MyBusinessEmailsData,
    Record<string, never>
  >(
    `query MyBusinessEmails {
      myBusinessEmails {
        ${BUSINESS_EMAIL_FIELDS}
      }
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.myBusinessEmails;
}

export async function addBusinessEmail(
  input: BusinessEmailInput,
): Promise<BusinessEmailActionResult> {
  const result = await requestBusinessGraphQL<
    BusinessEmailData,
    { input: BusinessEmailInput }
  >(
    `mutation AddBusinessEmail($input: AddBusinessEmailInput!) {
      addBusinessEmail(input: $input) {
        ${BUSINESS_EMAIL_FIELDS}
      }
    }`,
    { input },
  );

  if (!result.success) {
    return { success: false, message: result.message };
  }

  return { success: true, data: result.data.addBusinessEmail };
}

export async function updateBusinessEmail(
  emailId: string,
  input: BusinessEmailInput,
): Promise<BusinessEmail> {
  const result = await requestBusinessGraphQL<
    BusinessEmailData,
    { emailId: string; input: BusinessEmailInput }
  >(
    `mutation UpdateBusinessEmail(
      $emailId: String!,
      $input: UpdateBusinessEmailInput!
    ) {
      updateBusinessEmail(emailId: $emailId, input: $input) {
        ${BUSINESS_EMAIL_FIELDS}
      }
    }`,
    { emailId, input },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.updateBusinessEmail;
}

export async function setPrimaryBusinessEmail(
  emailId: string,
): Promise<BusinessEmail> {
  const result = await requestBusinessGraphQL<
    BusinessEmailData,
    { emailId: string }
  >(
    `mutation SetPrimaryBusinessEmail($emailId: String!) {
      setPrimaryBusinessEmail(emailId: $emailId) {
        ${BUSINESS_EMAIL_FIELDS}
      }
    }`,
    { emailId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.setPrimaryBusinessEmail;
}

export async function sendBusinessEmailVerificationCode(
  emailId: string,
): Promise<boolean> {
  const result = await requestBusinessGraphQL<
    SendBusinessEmailVerificationCodeData,
    { emailId: string }
  >(
    `mutation SendBusinessEmailVerificationCode($emailId: String!) {
      sendBusinessEmailVerificationCode(emailId: $emailId)
    }`,
    { emailId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.sendBusinessEmailVerificationCode;
}

export async function getBusinessEmailResendSeconds(
  emailId: string,
): Promise<number> {
  const result = await requestBusinessGraphQL<
    BusinessEmailResendSecondsData,
    { emailId: string }
  >(
    `query BusinessEmailResendSeconds($emailId: String!) {
      businessEmailResendSeconds(emailId: $emailId)
    }`,
    { emailId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.businessEmailResendSeconds;
}

export async function verifyBusinessEmail(
  emailId: string,
  code: string,
): Promise<BusinessEmail> {
  const result = await requestBusinessGraphQL<
    VerifyBusinessEmailData,
    { emailId: string; code: string }
  >(
    `mutation VerifyBusinessEmail(
      $emailId: String!,
      $code: String!
    ) {
      verifyBusinessEmail(emailId: $emailId, code: $code) {
        ${BUSINESS_EMAIL_FIELDS}
      }
    }`,
    { emailId, code },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.verifyBusinessEmail;
}

export async function deleteBusinessEmail(emailId: string): Promise<boolean> {
  const result = await requestBusinessGraphQL<
    DeleteBusinessEmailData,
    { emailId: string }
  >(
    `mutation DeleteBusinessEmail($emailId: String!) {
      deleteBusinessEmail(emailId: $emailId)
    }`,
    { emailId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.deleteBusinessEmail;
}
