'use server';

import type { StoreSearchResult } from './types';

interface SearchStoresData {
  searchStores?: StoreSearchResult[];
}

interface GraphQLResponse {
  data?: SearchStoresData;
  errors?: { message?: string }[];
}

const GRAPHQL_API_URL =
  process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql';

export async function searchStores(
  query: string,
): Promise<StoreSearchResult[]> {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return [];
  }

  let response: Response;

  try {
    response = await fetch(GRAPHQL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query SearchStores($query: String!) {
            searchStores(query: $query) {
              id
              name
              description
              slug
            }
          }
        `,
        variables: {
          query: normalizedQuery,
        },
      }),
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Unable to connect to the store service. Please try again.',
    );
  }

  let payload: GraphQLResponse;

  try {
    payload = (await response.json()) as GraphQLResponse;
  } catch {
    throw new Error(
      'Unable to complete the store search. Please try again.',
    );
  }

  const errorMessage = (payload.errors ?? [])
    .map((error) => error.message)
    .filter((message): message is string => Boolean(message))
    .join(' ');

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (!response.ok || !Array.isArray(payload.data?.searchStores)) {
    throw new Error(
      'Unable to complete the store search. Please try again.',
    );
  }

  return payload.data.searchStores.slice(0, 3);
}
