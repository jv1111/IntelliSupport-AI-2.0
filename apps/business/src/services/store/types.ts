export interface StoreInformation {
  id: string;
  name: string;
  description: string;
  slug: string;
  username: string;
  accountCreatedAt: string;
}

export interface UpdateStoreInformationInput {
  name: string;
  description: string;
}
