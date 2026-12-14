'use server';

import { revalidatePath } from 'next/cache';

import { requestBusinessGraphQL } from '../business-graphql';
import { businessSampleProductFields } from './graphql';
import type {
  BusinessSampleActionResult,
  BusinessSampleProduct,
} from './types';

interface SampleActionsData {
  addSampleProduct?: BusinessSampleProduct;
  addAllSampleProducts?: BusinessSampleProduct[];
  removeSampleProduct?: boolean;
  removeAllSampleProducts?: boolean;
}

export async function addBusinessSampleProduct(
  sampleKey: string,
): Promise<BusinessSampleActionResult> {
  const key = typeof sampleKey === 'string' ? sampleKey.trim() : '';

  if (!key) {
    return {
      success: false,
      message: 'A sample product is required.',
    };
  }

  const result = await requestBusinessGraphQL<
    SampleActionsData,
    { sampleKey: string }
  >(
    `mutation AddBusinessSampleProduct($sampleKey: String!) { addSampleProduct(sampleKey: $sampleKey) { ${businessSampleProductFields} } }`,
    { sampleKey: key },
  );

  if (!result.success) {
    return result;
  }

  if (!result.data.addSampleProduct) {
    return {
      success: false,
      message: 'Unable to add the sample product. Please try again.',
    };
  }

  revalidatePath('/samples');

  return { success: true };
}

export async function addAllBusinessSampleProducts(): Promise<BusinessSampleActionResult> {
  const result = await requestBusinessGraphQL<
    SampleActionsData,
    Record<string, never>
  >(
    `mutation AddAllBusinessSampleProducts { addAllSampleProducts { ${businessSampleProductFields} } }`,
    {},
  );

  if (!result.success) {
    return result;
  }

  if (!Array.isArray(result.data.addAllSampleProducts)) {
    return {
      success: false,
      message: 'Unable to add sample products. Please try again.',
    };
  }

  revalidatePath('/samples');

  return { success: true };
}

export async function removeBusinessSampleProduct(
  sampleKey: string,
): Promise<BusinessSampleActionResult> {
  const key = typeof sampleKey === 'string' ? sampleKey.trim() : '';

  if (!key) {
    return {
      success: false,
      message: 'A sample product is required.',
    };
  }

  const result = await requestBusinessGraphQL<
    SampleActionsData,
    { sampleKey: string }
  >(
    'mutation RemoveBusinessSampleProduct($sampleKey: String!) { removeSampleProduct(sampleKey: $sampleKey) }',
    { sampleKey: key },
  );

  if (!result.success) {
    return result;
  }

  if (!result.data.removeSampleProduct) {
    return {
      success: false,
      message: 'Unable to remove the sample product. Please try again.',
    };
  }

  revalidatePath('/samples');

  return { success: true };
}

export async function removeAllBusinessSampleProducts(): Promise<BusinessSampleActionResult> {
  const result = await requestBusinessGraphQL<
    SampleActionsData,
    Record<string, never>
  >('mutation RemoveAllBusinessSampleProducts { removeAllSampleProducts }', {});

  if (!result.success) {
    return result;
  }

  if (!result.data.removeAllSampleProducts) {
    return {
      success: false,
      message: 'Unable to remove sample products. Please try again.',
    };
  }

  revalidatePath('/samples');

  return { success: true };
}
