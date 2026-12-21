export interface GraphQLError {
  message?: string;
}

export interface GraphQLPayload<TData> {
  data?: TData;
  errors?: GraphQLError[];
}

interface GraphQLRequestOptions<TVariables> {
  variables?: TVariables;
  cookie?: string;
  headers?: Record<string, string>;
}

export type GraphQLRequestResult<TData> =
  | {
      success: true;
      response: Response;
      payload: GraphQLPayload<TData>;
    }
  | {
      success: false;
      reason: 'network' | 'invalid-response';
    };

const GRAPHQL_API_URL =
  process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql';

export function getGraphQLErrorMessage(
  errors: GraphQLError[] | undefined,
): string | undefined {
  const messages = (Array.isArray(errors) ? errors : [])
    .map((error) => error.message)
    .filter((message): message is string => Boolean(message));

  return messages.length ? messages.join(' ') : undefined;
}

export async function requestGraphQL<TData, TVariables = undefined>(
  query: string,
  options: GraphQLRequestOptions<TVariables> = {},
): Promise<GraphQLRequestResult<TData>> {
  let response: Response;

  try {
    response = await fetch(GRAPHQL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options.cookie ? { Cookie: options.cookie } : {}),
        ...options.headers,
      },
      body: JSON.stringify({
        query,
        ...(options.variables === undefined
          ? {}
          : { variables: options.variables }),
      }),
      cache: 'no-store',
    });
  } catch {
    return {
      success: false,
      reason: 'network',
    };
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    return {
      success: false,
      reason: 'invalid-response',
    };
  }

  if (typeof result !== 'object' || result === null || Array.isArray(result)) {
    return {
      success: false,
      reason: 'invalid-response',
    };
  }

  return {
    success: true,
    response,
    payload: result as GraphQLPayload<TData>,
  };
}
