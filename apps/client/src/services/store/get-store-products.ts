import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';
import type { StoreProduct, StoreSearchResult } from './types';

interface SearchStoresData {
  searchStores?: StoreSearchResult[];
}

interface StoreProductsData {
  storeProducts?: StoreProduct[];
}

interface BookmarkedProductsData {
  myBookmarkedProducts?: StoreProduct[];
}

export async function searchStores(
  query: string,
): Promise<StoreSearchResult[]> {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return [];
  }

  const result = await requestGraphQL<SearchStoresData, { query: string }>(
    `query SearchStores($query: String!) {
      searchStores(query: $query) {
        id
        name
        description
        slug
      }
    }`,
    {
      variables: {
        query: normalizedQuery,
      },
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the store service. Please try again.'
        : 'Unable to complete the store search. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const stores = result.payload.data?.searchStores;

  if (!result.response.ok || !Array.isArray(stores)) {
    throw new Error('Unable to complete the store search. Please try again.');
  }

  return stores.slice(0, 3);
}

export async function getStoreProducts(
  slug: string,
  search = '',
): Promise<StoreProduct[]> {
  const normalizedSlug = slug.trim();

  if (!normalizedSlug) {
    return [];
  }

  const result = await requestGraphQL<
    StoreProductsData,
    { slug: string; search: string | null }
  >(
    `query StoreProducts($slug: String!, $search: String) {
      storeProducts(slug: $slug, search: $search) {
        id
        name
        description
        price
        organization
        imageUrl
      }
    }`,
    {
      variables: {
        slug: normalizedSlug,
        search: search.trim() || null,
      },
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the store service. Please try again.'
        : 'Unable to complete the product request. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const products = result.payload.data?.storeProducts;

  if (!result.response.ok || !Array.isArray(products)) {
    throw new Error(
      'Unable to complete the product request. Please try again.',
    );
  }

  return products;
}

export async function getBookmarkedProducts(): Promise<StoreProduct[]> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<BookmarkedProductsData>(
    `query MyBookmarkedProducts {
      myBookmarkedProducts {
        id
        name
        description
        price
        organization
        imageUrl
      }
    }`,
    {
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the bookmark service. Please try again.'
        : 'Unable to load bookmarked products. Please try again.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const products = result.payload.data?.myBookmarkedProducts;

  if (!result.response.ok || !Array.isArray(products)) {
    throw new Error('Unable to load bookmarked products. Please try again.');
  }

  return products;
}
