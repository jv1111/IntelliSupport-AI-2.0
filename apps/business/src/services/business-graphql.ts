import {
  BUSINESS_SESSION_COOKIE_NAME,
  getBusinessSessionToken,
} from '@/lib/auth/session-cookie';
import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';

export type BusinessGraphQLResult<TData> =
  { success: true; data: TData } | { success: false; message: string };

export async function requestBusinessGraphQL<TData, TVariables>(
  query: string,
  variables: TVariables,
): Promise<BusinessGraphQLResult<TData>> {
  const sessionToken = await getBusinessSessionToken();

  if (!sessionToken) {
    return { success: false, message: 'Authentication required.' };
  }

  const result = await requestGraphQL<TData, TVariables>(query, {
    variables,
    cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
  });

  if (!result.success) {
    return {
      success: false,
      message:
        result.reason === 'network'
          ? 'Unable to connect to the business service. Please try again.'
          : 'Unable to complete the business request. Please try again.',
    };
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    return { success: false, message: errorMessage };
  }

  if (!result.response.ok || !result.payload.data) {
    return {
      success: false,
      message: 'Unable to complete the business request. Please try again.',
    };
  }

  return { success: true, data: result.payload.data };
}
