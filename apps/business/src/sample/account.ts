export type AccountVerificationStatus = 'verified' | 'unverified';

export interface AccountEmail {
  id: string;
  label: string;
  address: string;
  isPrimary: boolean;
  status: AccountVerificationStatus;
}

export const accountStoreName = 'Stratos Systems';

export const accountUsername = 'jeremy';

export const accountCreatedAt = 'June 12, 2024';

export const accountStoreDescription =
  'Cloud infrastructure and managed IT solutions for growing businesses.';

export const accountStoreUrl = 'stratos-systems.intellisupport.com';

export const accountEmails: AccountEmail[] = [
  {
    id: 'primary-email',
    label: 'Primary Email',
    address: 'jeremy@stratossystems.com',
    isPrimary: true,
    status: 'verified',
  },
  {
    id: 'billing-email',
    label: 'Billing Email',
    address: 'billing@stratossystems.com',
    isPrimary: false,
    status: 'unverified',
  },
];

export interface AccountPhone {
  id: string;
  number: string;
  status: AccountVerificationStatus;
}

export const accountCountryPrefix = '+63 (PH)';

export const accountPhones: AccountPhone[] = [
  {
    id: 'primary-phone',
    number: '0917 123 4567',
    status: 'unverified',
  },
];
