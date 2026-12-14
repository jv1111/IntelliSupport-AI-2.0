export interface BusinessProduct {
  id: string;
  name: string;
  sku: string | null;
  description: string;
  organization: string | null;
  isSample: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessProductInput {
  name: string;
  description: string;
  sku?: string | null;
  organization?: string | null;
}

export interface BusinessProductUpdateInput {
  name?: string | null;
  description?: string | null;
  sku?: string | null;
  organization?: string | null;
}
