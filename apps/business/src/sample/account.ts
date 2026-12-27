export interface AccountPhone {
  id: string;
  number: string;
  status: 'verified' | 'unverified';
}

export const accountCountryPrefix = '+63 (PH)';

export const accountPhones: AccountPhone[] = [
  {
    id: 'primary-phone',
    number: '0917 123 4567',
    status: 'unverified',
  },
];
