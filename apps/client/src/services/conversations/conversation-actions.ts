'use server';

import { getGraphQLErrorMessage, requestGraphQL } from '@/lib/graphql';
import {
  CLIENT_SESSION_COOKIE_NAME,
  getClientSessionToken,
} from '@/lib/auth/session-cookie';
import { conversationFields } from './graphql';
import type {
  ClientInquiryBotQuestion,
  ClientInquiryBotReply,
  ConversationRecord,
} from './types';

interface ConversationData {
  createOrGetClientGeneralConversation?: ConversationRecord;
  sendClientGeneralConversationMessage?: ConversationRecord;
  sendClientInquiryMessage?: ConversationRecord;
  clientConversations?: ConversationRecord[];
  clientInquiryInstantChatReplyEnabled?: boolean;
  clientInquiryBotQuestions?: ClientInquiryBotQuestion[];
  sendClientInquiryBotReply?: ClientInquiryBotReply;
  restartClientInquiryBot?: ClientInquiryBotQuestion[];
  sendClientInquiryGeminiReply?: ConversationRecord;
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

  if (response === undefined || response === null) {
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

export async function sendClientInquiryGeminiReply(
  conversationId: string,
  content: string,
): Promise<ConversationRecord> {
  const normalizedConversationId = conversationId.trim();
  const normalizedContent = content.trim();

  if (!normalizedConversationId || !normalizedContent) {
    throw new Error('Conversation and message content are required.');
  }

  return requestClientConversation(
    `mutation SendClientInquiryGeminiReply(
      $conversationId: String!,
      $content: String!
    ) {
      sendClientInquiryGeminiReply(
        conversationId: $conversationId,
        content: $content
      ) {
        ${conversationFields}
      }
    }`,
    {
      conversationId: normalizedConversationId,
      content: normalizedContent,
    },
    'sendClientInquiryGeminiReply',
    'generate an AI reply',
  );
}

export async function getClientInquiryInstantChatReplyEnabled(
  productId: string,
): Promise<boolean> {
  const normalizedProductId = productId.trim();

  if (!normalizedProductId) {
    throw new Error('Product ID is required.');
  }

  return requestClientConversation(
    `query ClientInquiryInstantChatReplyEnabled($productId: String!) {
      clientInquiryInstantChatReplyEnabled(productId: $productId)
    }`,
    {
      productId: normalizedProductId,
    },
    'clientInquiryInstantChatReplyEnabled',
    'load instant chat reply settings',
  );
}

export async function getClientInquiryBotQuestions(
  productId: string,
  conversationId?: string,
): Promise<ClientInquiryBotQuestion[]> {
  const normalizedProductId = productId.trim();

  if (!normalizedProductId) {
    throw new Error('Product ID is required.');
  }

  return requestClientConversation(
    `query ClientInquiryBotQuestions(
      $productId: String!,
      $conversationId: String
    ) {
      clientInquiryBotQuestions(
        productId: $productId,
        conversationId: $conversationId
      ) {
        id
        label
        type
      }
    }`,
    {
      productId: normalizedProductId,
      conversationId: conversationId?.trim() || null,
    },
    'clientInquiryBotQuestions',
    'load suggested questions',
  );
}

export async function sendClientInquiryBotReply(
  productId: string,
  questionId: string,
  questionType: ClientInquiryBotQuestion['type'],
  conversationId?: string,
): Promise<ClientInquiryBotReply> {
  const normalizedProductId = productId.trim();
  const normalizedQuestionId = questionId.trim();

  if (!normalizedProductId || !normalizedQuestionId) {
    throw new Error('Product and question are required.');
  }

  return requestClientConversation(
    `mutation SendClientInquiryBotReply(
      $productId: String!,
      $questionId: String!,
      $questionType: String!,
      $conversationId: String
    ) {
      sendClientInquiryBotReply(
        productId: $productId,
        questionId: $questionId,
        questionType: $questionType,
        conversationId: $conversationId
      ) {
        conversation {
          ${conversationFields}
        }
        nextFollowUps {
          id
          label
          type
        }
      }
    }`,
    {
      productId: normalizedProductId,
      questionId: normalizedQuestionId,
      questionType,
      conversationId: conversationId?.trim() || null,
    },
    'sendClientInquiryBotReply',
    'send the selected question',
  );
}

export async function restartClientInquiryBot(
  productId: string,
  conversationId: string,
): Promise<ClientInquiryBotQuestion[]> {
  const normalizedProductId = productId.trim();
  const normalizedConversationId = conversationId.trim();

  if (!normalizedProductId || !normalizedConversationId) {
    throw new Error('Product and conversation are required.');
  }

  return requestClientConversation(
    `mutation RestartClientInquiryBot(
      $productId: String!,
      $conversationId: String!
    ) {
      restartClientInquiryBot(
        productId: $productId,
        conversationId: $conversationId
      ) {
        id
        label
        type
      }
    }`,
    {
      productId: normalizedProductId,
      conversationId: normalizedConversationId,
    },
    'restartClientInquiryBot',
    'restart the auto-reply',
  );
}
