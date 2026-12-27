export interface ClientEmail {
  id: string;
  email: string;
  isPrimary: boolean;
  replacesEmailId: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
