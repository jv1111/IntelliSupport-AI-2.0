export interface BusinessEmail {
  id: string;
  email: string;
  isPrimary: boolean;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  replacesEmailId: string | null;
}

export interface BusinessEmailInput {
  email: string;
}

export type BusinessEmailActionResult =
  { success: true; data: BusinessEmail } | { success: false; message: string };
