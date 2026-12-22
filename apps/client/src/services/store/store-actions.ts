'use server';

import { revalidatePath } from 'next/cache';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

interface SetClientProductBookmarkData {
  setClientProductBookmark?: boolean;
}

export async function setClientProductBookmark(
  productId: string,
  isBookmarked: boolean,
): Promise<boolean> {
  const normalizedProductId = productId.trim();

  if (!normalizedProductId) {
    throw new Error('Product ID is required.');
  }

  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<
    SetClientProductBookmarkData,
    { productId: string; isBookmarked: boolean }
  >(
    `mutation SetClientProductBookmark(
      $productId: String!,
      $isBookmarked: Boolean!
    ) {
      setClientProductBookmark(
        productId: $productId,
        isBookmarked: $isBookmarked
      )
    }`,
    {
      variables: {
        productId: normalizedProductId,
        isBookmarked,
      },
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the bookmark service. Please try again.'
        : 'Unable to update the bookmark. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const savedState = result.payload.data?.setClientProductBookmark;

  if (!result.response.ok || savedState !== isBookmarked) {
    throw new Error('Unable to update the bookmark. Please try again.');
  }

  revalidatePath('/saved-products-services');
  revalidatePath('/store/[storeName]', 'page');

  return savedState;
}
