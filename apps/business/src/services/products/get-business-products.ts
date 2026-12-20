import { requestBusinessGraphQL } from '../business-graphql';
import { businessProductFields } from './graphql';
import type { BusinessProduct } from './types';

interface ProductsData {
  products: BusinessProduct[];
}

interface ProductData {
  product: BusinessProduct;
}

export async function getBusinessProducts(
  search?: string,
): Promise<BusinessProduct[]> {
  const result = await requestBusinessGraphQL<
    ProductsData,
    { search: string | null }
  >(
    `query BusinessProducts($search: String) { products(search: $search) { ${businessProductFields} } }`,
    { search: search?.trim() || null },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.products;
}

export async function getBusinessProduct(
  id: string,
): Promise<BusinessProduct | null> {
  const result = await requestBusinessGraphQL<ProductData, { id: string }>(
    `query BusinessProduct($id: String!) { product(id: $id) { ${businessProductFields} } }`,
    { id },
  );

  if (!result.success) {
    if (result.message.includes('Product not found')) {
      return null;
    }

    throw new Error(result.message);
  }

  return result.data.product;
}
