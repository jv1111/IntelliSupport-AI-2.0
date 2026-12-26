'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  formatChatTime,
  type ChatMessage,
  type ConversationKind,
} from '@intellisupport/ui';

import { useBusinessConversationSocket } from '@/hooks/use-business-conversation-socket';
import type {
  ConversationRecord,
  ConversationMessageRecord,
} from '@/services/conversations/types';
import type { ConversationSocketEvent } from '@/services/conversations/conversation-socket';
import type { SupportTicketStatusLabel } from '@/services/support-tickets/types';

export type ConversationTicketStatus = SupportTicketStatusLabel;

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
  message: Pick<
    ConversationMessageRecord,
    'senderType' | 'isAutoReply' | 'content' | 'createdAt'
  >,
): ChatMessage {
  return {
    author: message.senderType === 'AGENT' ? 'customer' : 'contact',
    senderLabel:
      message.senderType === 'AGENT'
        ? 'You'
        : message.senderType === 'CUSTOMER'
          ? 'Client'
          : message.senderType === 'BOT'
            ? message.isAutoReply
              ? 'Auto-reply'
              : 'AI'
            : 'System',
    align: message.senderType === 'CUSTOMER' ? 'start' : 'end',
    tone:
      message.senderType === 'BOT'
        ? message.isAutoReply
          ? 'auto-reply'
          : 'ai'
        : undefined,
    text: message.content,
    time: formatChatTime(new Date(message.createdAt)),
  };
}

function toBusinessConversation(
  conversation: ConversationRecord,
): BusinessConversation {
  const latestMessage = conversation.messages.at(-1);
  const isInquiry = Boolean(conversation.productId);

  return {
    id: conversation.id,
    kind: isInquiry ? 'inquiry' : 'direct-message',
    title: conversation.customerName || 'Customer',
    subtitle: isInquiry
      ? (conversation.subject ?? 'Product Inquiry')
      : 'General Chat',
    preview: latestMessage?.content ?? '',
    updatedAt: latestMessage
      ? formatChatTime(new Date(latestMessage.createdAt))
      : '',
    messages: conversation.messages.map(toChatMessage),
  };
}

interface UseBusinessConversationsOptions {
  getConversations: () => Promise<ConversationRecord[]>;
  getConversation: (conversationId: string) => Promise<ConversationRecord>;
  sendAgentConversationMessage: (
    conversationId: string,
    content: string,
  ) => Promise<ConversationRecord>;
  sendGeneralChatMessage: (
    conversationId: string,
    content: string,
  ) => Promise<ConversationRecord>;
}

export function useBusinessConversations({
  getConversations,
  getConversation,
  sendAgentConversationMessage,
  sendGeneralChatMessage,
}: UseBusinessConversationsOptions) {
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

  const rememberMessages = useCallback((conversation: ConversationRecord) => {
    const ids = messageIdsRef.current.get(conversation.id) ?? new Set<string>();

    conversation.messages.forEach((message) => ids.add(message.id));
    messageIdsRef.current.set(conversation.id, ids);
  }, []);

  const applyConversation = useCallback(
    (conversation: ConversationRecord) => {
      rememberMessages(conversation);

      const updated = toBusinessConversation(conversation);

      setConversations((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    },
    [rememberMessages],
  );

  const refreshConversations = useCallback(async () => {
    const data = await getConversations();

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
  }, [getConversations, rememberMessages]);

  const selectConversation = useCallback((conversationId: string) => {
    selectedConversationIdRef.current = conversationId;
    setSelectedConversationId(conversationId);
  }, []);

  const sendMessage = useCallback(
    (conversationId: string, content: string) => {
      const conversation = conversations.find(
        (item) => item.id === conversationId,
      );

      if (!conversation) return;

      const send =
        conversation.kind === 'inquiry'
          ? sendAgentConversationMessage
          : sendGeneralChatMessage;

      void send(conversationId, content)
        .then(applyConversation)
        .catch((error: unknown) => {
          console.error('Unable to send conversation reply.', error);
        });
    },
    [
      applyConversation,
      conversations,
      sendAgentConversationMessage,
      sendGeneralChatMessage,
    ],
  );

  const handleMessage = useCallback((event: ConversationSocketEvent) => {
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
        kind: event.productId ? 'inquiry' : 'direct-message',
        title: event.customerName || 'Customer',
        subtitle: event.productId
          ? (event.subject ?? 'Product Inquiry')
          : 'General Chat',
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
      void getConversation(selectedId)
        .then((conversation) => {
          if (mountedRef.current) applyConversation(conversation);
        })
        .catch((error: unknown) => {
          console.error('Unable to refresh conversation history.', error);
        });
    }
  }, [applyConversation, getConversation, refreshConversations]);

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

    void getConversation(selectedConversationId)
      .then((conversation) => {
        if (active) applyConversation(conversation);
      })
      .catch((error: unknown) => {
        console.error('Unable to load conversation history.', error);
      });

    return () => {
      active = false;
    };
  }, [selectedConversationId, applyConversation, getConversation]);

  return {
    conversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
  };
}
