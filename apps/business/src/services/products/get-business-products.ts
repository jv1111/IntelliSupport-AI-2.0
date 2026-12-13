import { requestProductGraphQL } from './graphql';
import type { BusinessProduct } from './types';

interface ProductsData {
  products: BusinessProduct[];
}

interface ProductData {
  product: BusinessProduct;
}

export async function getBusinessProducts(): Promise<BusinessProduct[]> {
  const result = await requestProductGraphQL<
    ProductsData,
    Record<string, never>
  >(
    'query BusinessProducts { products { id name sku description organization imageUrl createdAt updatedAt } }',
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.products;
}

export async function getBusinessProduct(
  id: string,
): Promise<BusinessProduct | null> {
  const result = await requestProductGraphQL<ProductData, { id: string }>(
    'query BusinessProduct($id: String!) { product(id: $id) { id name sku description organization imageUrl createdAt updatedAt } }',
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
