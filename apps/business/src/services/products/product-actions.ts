'use server';

import { revalidatePath } from 'next/cache';

import { requestBusinessGraphQL } from '../business-graphql';
import { businessProductFields } from './graphql';
import type {
  BusinessProduct,
  BusinessProductInput,
  BusinessProductUpdateInput,
} from './types';

interface ProductData {
  createProduct?: BusinessProduct;
  updateProduct?: BusinessProduct;
  deleteProduct?: boolean;
}

export async function createBusinessProduct(input: BusinessProductInput) {
  const result = await requestBusinessGraphQL<
    ProductData,
    { input: BusinessProductInput }
  >(
    `mutation CreateBusinessProduct($input: CreateProductInput!) { createProduct(input: $input) { ${businessProductFields} } }`,
    { input },
  );

  if (!result.success) {
    return result;
  }

  const product = result.data.createProduct;

  if (!product) {
    return {
      success: false as const,
      message: 'Unable to create the product. Please try again.',
    };
  }

  revalidatePath('/products');
  return { success: true as const, product };
}

export async function updateBusinessProduct(
  id: string,
  input: BusinessProductUpdateInput,
) {
  const result = await requestBusinessGraphQL<
    ProductData,
    { id: string; input: BusinessProductUpdateInput }
  >(
    `mutation UpdateBusinessProduct($id: String!, $input: UpdateProductInput!) { updateProduct(id: $id, input: $input) { ${businessProductFields} } }`,
    { id, input },
  );

  if (!result.success) {
    return result;
  }

  const product = result.data.updateProduct;

  if (!product) {
    return {
      success: false as const,
      message: 'Unable to update the product. Please try again.',
    };
  }

  revalidatePath('/products');
  revalidatePath(`/products/${id}/edit`);
  return { success: true as const, product };
}

export async function deleteBusinessProduct(id: string) {
  const result = await requestBusinessGraphQL<ProductData, { id: string }>(
    'mutation DeleteBusinessProduct($id: String!) { deleteProduct(id: $id) }',
    { id },
  );

  if (!result.success) {
    return result;
  }

  if (!result.data.deleteProduct) {
    return {
      success: false as const,
      message: 'Unable to delete the product. Please try again.',
    };
  }

  revalidatePath('/products');
  return { success: true as const };
}
