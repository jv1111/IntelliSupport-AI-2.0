'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import { generalChatConversationFields } from './graphql';
import type { GeneralChatConversation } from './types';

interface GeneralConversationsData {
  generalChatConversations: GeneralChatConversation[];
}

interface GeneralConversationData {
  generalChatConversation: GeneralChatConversation;
}

export async function getGeneralChatConversations(): Promise<
  GeneralChatConversation[]
> {
  const result = await requestBusinessGraphQL<
    GeneralConversationsData,
    Record<string, never>
  >(
    `query GeneralChatConversations {
      generalChatConversations {
        ${generalChatConversationFields}
      }
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.generalChatConversations;
}

export async function getGeneralChatConversation(
  id: string,
): Promise<GeneralChatConversation> {
  const normalizedId = id.trim();

  if (!normalizedId) {
    throw new Error('Conversation ID is required.');
  }

  const result = await requestBusinessGraphQL<
    GeneralConversationData,
    { id: string }
  >(
    `query GeneralChatConversation($id: String!) {
      generalChatConversation(id: $id) {
        ${generalChatConversationFields}
      }
    }`,
    { id: normalizedId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.generalChatConversation;
}
