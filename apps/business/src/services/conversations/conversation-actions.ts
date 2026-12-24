'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import { conversationFields } from './graphql';
import type { ConversationRecord } from './types';

interface SendConversationMessageData {
  sendAgentConversationMessage: ConversationRecord;
  sendGeneralChatMessage: ConversationRecord;
}

async function sendConversationMessage(
  mutation: keyof SendConversationMessageData,
  id: string,
  content: string,
): Promise<ConversationRecord> {
  const normalizedId = id.trim();
  const normalizedContent = content.trim();

  if (!normalizedId || !normalizedContent) {
    throw new Error('Conversation and message content are required.');
  }

  const result = await requestBusinessGraphQL<
    SendConversationMessageData,
    { id: string; content: string }
  >(
    `mutation SendConversationMessage($id: String!, $content: String!) {
      ${mutation}(id: $id, content: $content) {
        ${conversationFields}
      }
    }`,
    {
      id: normalizedId,
      content: normalizedContent,
    },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data[mutation];
}

export async function sendAgentConversationMessage(
  id: string,
  content: string,
): Promise<ConversationRecord> {
  return sendConversationMessage('sendAgentConversationMessage', id, content);
}

export async function sendGeneralChatMessage(
  id: string,
  content: string,
): Promise<ConversationRecord> {
  return sendConversationMessage('sendGeneralChatMessage', id, content);
}
