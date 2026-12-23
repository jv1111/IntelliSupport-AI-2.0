'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { formatChatTime } from '@intellisupport/ui';

import type {
  GeneralChatConversation,
  GeneralChatMessage,
} from '@/services/conversations/types';
import { useConversationSocket } from '@/hooks/use-conversation-socket';
import type { GeneralChatSocketEvent } from '@/services/conversations/conversation-socket';
import type {
  Conversation,
  ConversationMessage,
} from '@/components/conversations/conversation-types';

interface UseClientConversationsOptions {
  storeName: string;
  selectedStoreName: string;
  getOrCreateConversation: (
    storeSlug: string,
  ) => Promise<GeneralChatConversation>;
  sendConversationMessage: (
    conversationId: string,
    content: string,
  ) => Promise<GeneralChatConversation>;
}

function toClientMessage(
  message: Pick<
    GeneralChatMessage,
    'id' | 'senderType' | 'content' | 'createdAt'
  >,
): ConversationMessage {
  return {
    id: message.id,
    author: message.senderType === 'CUSTOMER' ? 'customer' : 'contact',
    text: message.content,
    time: formatChatTime(new Date(message.createdAt)),
  };
}

function toClientConversation(
  conversation: GeneralChatConversation,
  storeName: string,
): Conversation {
  const messages = conversation.messages.map(toClientMessage);
  const latestMessage = messages.at(-1);

  return {
    id: conversation.id,
    kind: 'direct-message',
    badgeLabel: 'General Chat',
    title: '',
    organization: storeName,
    subtitle: '',
    preview: latestMessage?.text ?? '',
    updatedAt: latestMessage?.time ?? '',
    messages,
  };
}

export function useClientConversations({
  storeName,
  selectedStoreName,
  getOrCreateConversation,
  sendConversationMessage,
}: UseClientConversationsOptions) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] =
    useState('general-chat');

  const hasConnectedRef = useRef(false);

  const selectConversation = useCallback((conversationId: string) => {
    setSelectedConversationId(conversationId);
  }, []);

  const applyConversation = useCallback(
    (data: GeneralChatConversation) => {
      setConversations((current) => {
        const existing = current.find(
          (conversation) => conversation.id === data.id,
        );
        const conversation = toClientConversation(data, selectedStoreName);
        const messages = [...conversation.messages];
        const knownIds = new Set(messages.map((message) => message.id));

        existing?.messages.forEach((message) => {
          if (!knownIds.has(message.id)) {
            messages.push(message);
            knownIds.add(message.id);
          }
        });

        const mergedConversation = {
          ...conversation,
          messages,
          preview: messages.at(-1)?.text ?? '',
          updatedAt: messages.at(-1)?.time ?? '',
        };

        return [
          ...current.filter((item) => item.kind === 'ticket'),
          mergedConversation,
        ];
      });

      setSelectedConversationId((current) =>
        current === 'general-chat' ? data.id : current,
      );
    },
    [selectedStoreName],
  );

  const refreshConversation = useCallback(async () => {
    const data = await getOrCreateConversation(storeName);
    applyConversation(data);
  }, [applyConversation, getOrCreateConversation, storeName]);

  const handleMessage = useCallback((event: GeneralChatSocketEvent) => {
    const message = toClientMessage(event.message);

    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== event.conversationId) {
          return conversation;
        }

        if (conversation.messages.some((item) => item.id === message.id)) {
          return conversation;
        }

        return {
          ...conversation,
          preview: message.text,
          updatedAt: message.time,
          messages: [...conversation.messages, message],
        };
      }),
    );
  }, []);

  const handleSocketConnect = useCallback(() => {
    if (!hasConnectedRef.current) {
      hasConnectedRef.current = true;
      return;
    }

    void refreshConversation().catch((error: unknown) => {
      console.error('Unable to refresh conversation history.', error);
    });
  }, [refreshConversation]);

  const connectSocket = useConversationSocket(
    handleMessage,
    handleSocketConnect,
  );

  useEffect(() => {
    let mounted = true;

    void getOrCreateConversation(storeName)
      .then((data) => {
        if (!mounted) return;

        applyConversation(data);
        connectSocket();
      })
      .catch((error: unknown) => {
        console.error('Unable to load General Chat.', error);
      });

    return () => {
      mounted = false;
    };
  }, [applyConversation, connectSocket, getOrCreateConversation, storeName]);

  const sendMessage = useCallback(
    (conversationId: string, content: string) => {
      if (conversationId === 'general-chat') return;

      void sendConversationMessage(conversationId, content)
        .then(applyConversation)
        .catch((error: unknown) => {
          console.error('Unable to send General Chat message.', error);
        });
    },
    [applyConversation, sendConversationMessage],
  );

  return {
    conversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
  };
}
