import { requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

export interface ClientSessionUser {
  id: string;
  username: string;
}

interface ClientSessionData {
  myClient?: ClientSessionUser | null;
}

export async function getClientSession(): Promise<ClientSessionUser | null> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    return null;
  }

  const result = await requestGraphQL<ClientSessionData>(
    'query ClientSession { myClient { id username } }',
    {
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success || !result.response.ok) {
    return null;
  }

  if (result.payload.errors?.length) {
    return null;
  }

  return result.payload.data?.myClient ?? null;
}
