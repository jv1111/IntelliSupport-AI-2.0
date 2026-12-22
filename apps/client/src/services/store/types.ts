export interface StoreSearchResult {
  id: string;
  name: string;
  description: string;
  slug: string;
}

export interface StoreProduct {
  id: string;
  name: string;
  description: string;
  price: number | null;
  organization: string | null;
  imageUrl: string | null;
}
