import { requestBusinessGraphQL } from '../business-graphql';
import { businessSampleProductFields } from './graphql';
import type { BusinessSampleProduct } from './types';

interface SampleProductsData {
  sampleProducts: BusinessSampleProduct[];
}

export async function getBusinessSamples(): Promise<BusinessSampleProduct[]> {
  const result = await requestBusinessGraphQL<
    SampleProductsData,
    Record<string, never>
  >(
    `query BusinessSampleProducts { sampleProducts { ${businessSampleProductFields} } }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.sampleProducts;
}
