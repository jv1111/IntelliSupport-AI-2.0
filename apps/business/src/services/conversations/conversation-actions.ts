'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import { generalChatConversationFields } from './graphql';
import type { GeneralChatConversation } from './types';

interface SendGeneralChatMessageData {
  sendGeneralChatMessage: GeneralChatConversation;
}

export async function sendGeneralChatMessage(
  id: string,
  content: string,
): Promise<GeneralChatConversation> {
  const normalizedId = id.trim();
  const normalizedContent = content.trim();

  if (!normalizedId || !normalizedContent) {
    throw new Error('Conversation and message content are required.');
  }

  const result = await requestBusinessGraphQL<
    SendGeneralChatMessageData,
    { id: string; content: string }
  >(
    `mutation SendGeneralChatMessage($id: String!, $content: String!) {
      sendGeneralChatMessage(id: $id, content: $content) {
        ${generalChatConversationFields}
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

  return result.data.sendGeneralChatMessage;
}
