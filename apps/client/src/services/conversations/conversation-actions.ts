'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';
import { conversationFields } from './graphql';
import type { ConversationRecord } from './types';

interface ConversationData {
  createOrGetClientGeneralConversation?: ConversationRecord;
  sendClientGeneralConversationMessage?: ConversationRecord;
  sendClientInquiryMessage?: ConversationRecord;
  clientConversations?: ConversationRecord[];
}

type ConversationDataField = keyof ConversationData;

async function requestClientConversation<
  TVariables,
  TField extends ConversationDataField,
>(
  query: string,
  variables: TVariables,
  responseField: TField,
  operation = 'complete the conversation request',
): Promise<NonNullable<ConversationData[TField]>> {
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
        : `Unable to ${operation}.`,
    );
  }

  const errorMessage = getGraphQLErrorMessage(result.payload.errors);

  if (errorMessage) {
    throw new Error(errorMessage);
  }

  if (!result.response.ok || !result.payload.data) {
    throw new Error(`Unable to ${operation}.`);
  }

  const response = result.payload.data[responseField];

  if (!response) {
    throw new Error('Conversation response is unavailable.');
  }

  return response as NonNullable<ConversationData[TField]>;
}

export async function getOrCreateClientGeneralConversation(
  storeSlug: string,
): Promise<ConversationRecord> {
  const normalizedSlug = storeSlug.trim();

  if (!normalizedSlug) {
    throw new Error('Store slug is required.');
  }

  return requestClientConversation(
    `mutation CreateOrGetClientGeneralConversation($storeSlug: String!) {
      createOrGetClientGeneralConversation(storeSlug: $storeSlug) {
        ${conversationFields}
      }
    }`,
    { storeSlug: normalizedSlug },
    'createOrGetClientGeneralConversation',
  );
}

export async function getClientConversations(
  storeSlug: string,
): Promise<ConversationRecord[]> {
  const normalizedSlug = storeSlug.trim();

  if (!normalizedSlug) {
    throw new Error('Store slug is required.');
  }

  return requestClientConversation(
    `query ClientConversations($storeSlug: String!) {
      clientConversations(storeSlug: $storeSlug) {
        ${conversationFields}
      }
    }`,
    { storeSlug: normalizedSlug },
    'clientConversations',
    'load conversations',
  );
}

export async function sendClientGeneralConversationMessage(
  conversationId: string,
  content: string,
): Promise<ConversationRecord> {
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
        ${conversationFields}
      }
    }`,
    {
      id: normalizedId,
      content: normalizedContent,
    },
    'sendClientGeneralConversationMessage',
  );
}

export async function sendClientInquiryMessage(
  productId: string,
  content: string,
  conversationId?: string,
): Promise<ConversationRecord> {
  const normalizedProductId = productId.trim();
  const normalizedContent = content.trim();
  const normalizedConversationId = conversationId?.trim() || null;

  if (!normalizedProductId || !normalizedContent) {
    throw new Error('Product and message content are required.');
  }

  return requestClientConversation(
    `mutation SendClientInquiryMessage(
      $productId: String!,
      $content: String!,
      $conversationId: String
    ) {
      sendClientInquiryMessage(
        productId: $productId,
        content: $content,
        conversationId: $conversationId
      ) {
        ${conversationFields}
      }
    }`,
    {
      productId: normalizedProductId,
      content: normalizedContent,
      conversationId: normalizedConversationId,
    },
    'sendClientInquiryMessage',
  );
}
