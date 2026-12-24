'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import { conversationFields } from './graphql';
import type { ConversationRecord } from './types';

interface ConversationsData {
  conversations: ConversationRecord[];
}

interface ConversationData {
  conversation: ConversationRecord;
}

export async function getConversations(): Promise<ConversationRecord[]> {
  const result = await requestBusinessGraphQL<
    ConversationsData,
    Record<string, never>
  >(
    `query Conversations {
      conversations {
        ${conversationFields}
      }
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.conversations;
}

export async function getConversation(id: string): Promise<ConversationRecord> {
  const normalizedId = id.trim();

  if (!normalizedId) {
    throw new Error('Conversation ID is required.');
  }

  const result = await requestBusinessGraphQL<ConversationData, { id: string }>(
    `query Conversation($id: String!) {
      conversation(id: $id) {
        ${conversationFields}
      }
    }`,
    { id: normalizedId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.conversation;
}
