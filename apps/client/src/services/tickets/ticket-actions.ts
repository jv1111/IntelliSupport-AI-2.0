'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

export type ClientSupportTicketStatus =
  'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type ClientSupportTicketPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ClientSupportTicketRecord {
  id: string;
  code: string;
  subject: string;
  status: ClientSupportTicketStatus;
  priority: ClientSupportTicketPriority;
  productName: string | null;
  conversationId: string | null;
  updatedAt: string;
}

interface ClientConversationTicket {
  supportTicket: ClientSupportTicketRecord | null;
}

interface ClientSupportTicketsData {
  clientConversations?: ClientConversationTicket[] | null;
}

export async function getClientSupportTickets(
  storeSlug: string,
): Promise<ClientSupportTicketRecord[]> {
  const normalizedSlug = storeSlug.trim();

  if (!normalizedSlug) {
    throw new Error('Store slug is required.');
  }

  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<
    ClientSupportTicketsData,
    { storeSlug: string }
  >(
    `query ClientSupportTickets($storeSlug: String!) {
      clientConversations(storeSlug: $storeSlug) {
        supportTicket {
          id
          code
          subject
          status
          priority
          productName
          conversationId
          updatedAt
        }
      }
    }`,
    {
      variables: { storeSlug: normalizedSlug },
      cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
    },
  );

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the ticket service.'
        : 'Unable to load support tickets.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (!result.response.ok || !result.payload.data) {
    throw new Error('Unable to load support tickets.');
  }

  const conversations = result.payload.data.clientConversations;

  if (!Array.isArray(conversations)) {
    throw new Error('Ticket response is unavailable.');
  }

  return conversations
    .flatMap(({ supportTicket }) => (supportTicket ? [supportTicket] : []))
    .sort(
      (first, second) =>
        new Date(second.updatedAt).getTime() -
        new Date(first.updatedAt).getTime(),
    );
}
