'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  formatChatTime,
  type ChatMessage,
  type ConversationKind,
} from '@intellisupport/ui';

import { useBusinessConversationSocket } from '@/hooks/use-business-conversation-socket';
import {
  getGeneralChatConversation,
  getGeneralChatConversations,
} from '@/services/conversations/get-general-chat-conversations';
import { sendGeneralChatMessage } from '@/services/conversations/conversation-actions';
import type {
  GeneralChatConversation,
  GeneralChatMessage,
} from '@/services/conversations/types';
import type { GeneralChatSocketEvent } from '@/services/conversations/conversation-socket';

export type ConversationTicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface BusinessConversation {
  id: string;
  kind: ConversationKind;
  title: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: ConversationTicketStatus;
  online?: boolean;
  messages: ChatMessage[];
}

function toChatMessage(
  message: Pick<GeneralChatMessage, 'senderType' | 'content' | 'createdAt'>,
): ChatMessage {
  return {
    author: message.senderType === 'AGENT' ? 'customer' : 'contact',
    text: message.content,
    time: formatChatTime(new Date(message.createdAt)),
  };
}

function toBusinessConversation(
  conversation: GeneralChatConversation,
): BusinessConversation {
  const latestMessage = conversation.messages.at(-1);

  return {
    id: conversation.id,
    kind: 'direct-message',
    title: conversation.customerName || 'Customer',
    subtitle: 'General Chat',
    preview: latestMessage?.content ?? '',
    updatedAt: latestMessage
      ? formatChatTime(new Date(latestMessage.createdAt))
      : '',
    messages: conversation.messages.map(toChatMessage),
  };
}

export function useBusinessConversations() {
  const [conversations, setConversations] = useState<BusinessConversation[]>(
    [],
  );
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | undefined
  >(undefined);

  const selectedConversationIdRef = useRef<string | undefined>(undefined);
  const messageIdsRef = useRef<Map<string, Set<string>>>(new Map());
  const hasConnectedRef = useRef(false);
  const mountedRef = useRef(false);

  const rememberMessages = useCallback(
    (conversation: GeneralChatConversation) => {
      const ids =
        messageIdsRef.current.get(conversation.id) ?? new Set<string>();

      conversation.messages.forEach((message) => ids.add(message.id));
      messageIdsRef.current.set(conversation.id, ids);
    },
    [],
  );

  const applyConversation = useCallback(
    (conversation: GeneralChatConversation) => {
      rememberMessages(conversation);

      const updated = toBusinessConversation(conversation);

      setConversations((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    },
    [rememberMessages],
  );

  const refreshConversations = useCallback(async () => {
    const data = await getGeneralChatConversations();

    if (!mountedRef.current) return;

    data.forEach(rememberMessages);

    const refreshed = data.map(toBusinessConversation);

    setConversations((current) => {
      const currentById = new Map(
        current.map((conversation) => [conversation.id, conversation]),
      );

      return refreshed.map((conversation) => {
        const existing = currentById.get(conversation.id);

        return existing &&
          existing.messages.length > conversation.messages.length
          ? { ...conversation, messages: existing.messages }
          : conversation;
      });
    });

    if (!selectedConversationIdRef.current && refreshed[0]) {
      selectedConversationIdRef.current = refreshed[0].id;
      setSelectedConversationId(refreshed[0].id);
    }
  }, [rememberMessages]);

  const selectConversation = useCallback((conversationId: string) => {
    selectedConversationIdRef.current = conversationId;
    setSelectedConversationId(conversationId);
  }, []);

  const sendMessage = useCallback(
    (conversationId: string, content: string) => {
      void sendGeneralChatMessage(conversationId, content)
        .then(applyConversation)
        .catch((error: unknown) => {
          console.error('Unable to send General Chat reply.', error);
        });
    },
    [applyConversation],
  );

  const handleMessage = useCallback((event: GeneralChatSocketEvent) => {
    if (!mountedRef.current) return;

    const ids =
      messageIdsRef.current.get(event.conversationId) ?? new Set<string>();

    if (ids.has(event.message.id)) return;

    ids.add(event.message.id);
    messageIdsRef.current.set(event.conversationId, ids);

    const message = toChatMessage(event.message);

    setConversations((current) => {
      const existing = current.find(
        (conversation) => conversation.id === event.conversationId,
      );

      const base: BusinessConversation = existing ?? {
        id: event.conversationId,
        kind: 'direct-message',
        title: event.customerName || 'Customer',
        subtitle: 'General Chat',
        preview: '',
        updatedAt: '',
        messages: [],
      };

      const updated: BusinessConversation = {
        ...base,
        title: event.customerName || base.title,
        preview: message.text,
        updatedAt: message.time,
        messages:
          selectedConversationIdRef.current === event.conversationId
            ? [...base.messages, message]
            : base.messages,
      };

      return existing
        ? current.map((conversation) =>
            conversation.id === event.conversationId ? updated : conversation,
          )
        : [updated, ...current];
    });

    if (!selectedConversationIdRef.current) {
      selectedConversationIdRef.current = event.conversationId;
      setSelectedConversationId(event.conversationId);
    }
  }, []);

  const handleConnect = useCallback(() => {
    if (!hasConnectedRef.current) {
      hasConnectedRef.current = true;
      return;
    }

    void refreshConversations().catch((error: unknown) => {
      console.error('Unable to refresh General Chat conversations.', error);
    });

    const selectedId = selectedConversationIdRef.current;

    if (selectedId) {
      void getGeneralChatConversation(selectedId)
        .then((conversation) => {
          if (mountedRef.current) applyConversation(conversation);
        })
        .catch((error: unknown) => {
          console.error('Unable to refresh conversation history.', error);
        });
    }
  }, [applyConversation, refreshConversations]);

  const connectSocket = useBusinessConversationSocket(
    handleMessage,
    handleConnect,
  );

  useEffect(() => {
    mountedRef.current = true;

    void refreshConversations()
      .then(() => {
        if (mountedRef.current) connectSocket();
      })
      .catch((error: unknown) => {
        console.error('Unable to load General Chat conversations.', error);
      });

    return () => {
      mountedRef.current = false;
    };
  }, [connectSocket, refreshConversations]);

  useEffect(() => {
    if (!selectedConversationId) return;

    let active = true;

    void getGeneralChatConversation(selectedConversationId)
      .then((conversation) => {
        if (active) applyConversation(conversation);
      })
      .catch((error: unknown) => {
        console.error('Unable to load conversation history.', error);
      });

    return () => {
      active = false;
    };
  }, [selectedConversationId, applyConversation]);

  return {
    conversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
  };
}
