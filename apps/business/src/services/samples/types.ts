export interface BusinessSampleProduct {
  sampleKey: string;
  title: string;
  provider: string;
  category: string;
  startingPrice: string;
  billingPeriod: string;
  description: string;
  added: boolean;
  productId: string | null;
}

export type BusinessSampleActionResult =
  { success: true } | { success: false; message: string };
