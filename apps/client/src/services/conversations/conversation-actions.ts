'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import { generalChatConversationFields } from './graphql';
import type { GeneralChatConversation } from './types';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';

interface ConversationData {
  createOrGetClientGeneralConversation?: GeneralChatConversation;
  sendClientGeneralConversationMessage?: GeneralChatConversation;
}

type ConversationDataField = keyof ConversationData;

async function requestClientConversation<TVariables>(
  query: string,
  variables: TVariables,
  responseField: ConversationDataField,
): Promise<GeneralChatConversation> {
  const sessionToken = await getClientSessionToken();

  if (!sessionToken) {
    throw new Error('Client authentication required.');
  }

  const result = await requestGraphQL<ConversationData, TVariables>(query, {
    variables,
    cookie: `${CLIENT_SESSION_COOKIE_NAME}=${sessionToken}`,
  });

  if (!result.success) {
    throw new Error(
      result.reason === 'network'
        ? 'Unable to connect to the conversation service.'
        : 'Unable to complete the conversation request.',
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (!result.response.ok || !result.payload.data) {
    throw new Error('Unable to complete the conversation request.');
  }

  const conversation = result.payload.data[responseField];

  if (!conversation) {
    throw new Error('Conversation response is unavailable.');
  }

  return conversation;
}

export async function getOrCreateClientGeneralConversation(
  storeSlug: string,
): Promise<GeneralChatConversation> {
  const normalizedSlug = storeSlug.trim();

  if (!normalizedSlug) {
    throw new Error('Store slug is required.');
  }

  return requestClientConversation(
    `mutation CreateOrGetClientGeneralConversation($storeSlug: String!) {
      createOrGetClientGeneralConversation(storeSlug: $storeSlug) {
        ${generalChatConversationFields}
      }
    }`,
    { storeSlug: normalizedSlug },
    'createOrGetClientGeneralConversation',
  );
}

export async function sendClientGeneralConversationMessage(
  conversationId: string,
  content: string,
): Promise<GeneralChatConversation> {
  const normalizedId = conversationId.trim();
  const normalizedContent = content.trim();

  if (!normalizedId || !normalizedContent) {
    throw new Error('Conversation and message content are required.');
  }

  return requestClientConversation(
    `mutation SendClientGeneralConversationMessage(
      $id: String!,
      $content: String!
    ) {
      sendClientGeneralConversationMessage(
        id: $id,
        content: $content
      ) {
        ${generalChatConversationFields}
      }
    }`,
    {
      id: normalizedId,
      content: normalizedContent,
    },
    'sendClientGeneralConversationMessage',
  );
}
