'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import type { StoreInformation, UpdateStoreInformationInput } from './types';

interface MyStoreData {
  myStore: StoreInformation;
}

interface UpdateMyStoreData {
  updateMyStore: StoreInformation;
}

export async function getMyStore(): Promise<StoreInformation> {
  const result = await requestBusinessGraphQL<
    MyStoreData,
    Record<string, never>
  >(
    `query MyStore {
      myStore {
        id
        name
        description
        slug
        username
        accountCreatedAt
      }
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.myStore;
}

export async function updateMyStore(
  input: UpdateStoreInformationInput,
): Promise<StoreInformation> {
  const result = await requestBusinessGraphQL<
    UpdateMyStoreData,
    { input: UpdateStoreInformationInput }
  >(
    `mutation UpdateMyStore($input: UpdateStoreInput!) {
      updateMyStore(input: $input) {
        id
        name
        description
        slug
        username
        accountCreatedAt
      }
    }`,
    { input },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.updateMyStore;
}
