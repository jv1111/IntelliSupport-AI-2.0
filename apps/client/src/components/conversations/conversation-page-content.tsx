'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { Card, type ConversationListEntry } from '@intellisupport/ui';
import type {
  ClientInquiryBotQuestion,
  ClientInquiryBotReply,
  ConversationRecord,
} from '@/services/conversations/types';
import { useClientConversations } from '@/hooks/use-client-conversations';
import { ConversationChatPanel } from './conversation-chat-panel';
import { ConversationListPanel } from './conversation-list-panel';
import type {
  Conversation,
  ConversationFilter,
  TicketStatus,
} from './conversation-types';

const SELECTED_STORE_CHANGE_EVENT = 'selected-store-change';

interface ConversationPageContentProps {
  storeName: string;
  getOrCreateConversation: (storeSlug: string) => Promise<ConversationRecord>;
  sendConversationMessage: (
    conversationId: string,
    content: string,
  ) => Promise<ConversationRecord>;
  getClientConversations: (storeSlug: string) => Promise<ConversationRecord[]>;
  sendInquiryMessage: (
    productId: string,
    content: string,
    conversationId?: string,
  ) => Promise<ConversationRecord>;
  getClientInquiryBotQuestions: (
    productId: string,
    conversationId?: string,
  ) => Promise<ClientInquiryBotQuestion[]>;
  sendClientInquiryBotReply: (
    productId: string,
    questionId: string,
    questionType: ClientInquiryBotQuestion['type'],
    conversationId?: string,
  ) => Promise<ClientInquiryBotReply>;
  initialInquiry?: {
    productId: string;
    productName: string;
  };
}

function subscribeToSelectedStore(onStoreChange: () => void) {
  window.addEventListener(SELECTED_STORE_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener(SELECTED_STORE_CHANGE_EVENT, onStoreChange);
  };
}

function getSelectedStoreSnapshot() {
  return window.sessionStorage.getItem('selectedStoreName');
}

function getServerSelectedStoreSnapshot() {
  return null;
}

function statusVariant(status: TicketStatus) {
  if (status === 'Open') return 'warning';
  if (status === 'In Progress') return 'info';
  return 'success';
}

function getConversationSearchText(
  conversation: Conversation,
  selectedStoreName: string,
) {
  return [
    conversation.kind === 'direct-message'
      ? selectedStoreName
      : conversation.title,
    conversation.organization,
    conversation.relatedItem,
    conversation.subtitle,
    conversation.ticketId,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function toListEntry(
  conversation: Conversation,
  selectedStoreName: string,
): ConversationListEntry {
  return {
    id: conversation.id,
    kind: conversation.kind,
    badgeLabel: conversation.badgeLabel,
    title:
      conversation.kind === 'ticket' ? conversation.title : selectedStoreName,
    subtitle:
      conversation.kind === 'ticket'
        ? `${conversation.relatedItem ?? 'Product or service'} · Support Ticket`
        : conversation.kind === 'inquiry'
          ? conversation.title
          : conversation.subtitle,
    preview: conversation.preview,
    updatedAt: conversation.updatedAt,
    ticketId: conversation.ticketId,
    status: conversation.ticketStatus
      ? {
          label: conversation.ticketStatus,
          variant: statusVariant(conversation.ticketStatus),
        }
      : undefined,
    online: conversation.online,
  };
}

export function ConversationPageContent({
  storeName,
  getOrCreateConversation,
  sendConversationMessage,
  getClientConversations,
  sendInquiryMessage,
  getClientInquiryBotQuestions,
  sendClientInquiryBotReply,
  initialInquiry,
}: ConversationPageContentProps) {
  const selectedStoreName =
    useSyncExternalStore(
      subscribeToSelectedStore,
      getSelectedStoreSnapshot,
      getServerSelectedStoreSnapshot,
    ) || 'Whole Foods Market';

  const {
    conversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
    quickQuestions,
    isLoadingQuickQuestions,
    isSendingBotReply,
    sendBotQuestion,
  } = useClientConversations({
    storeName,
    selectedStoreName,
    getOrCreateConversation,
    getClientConversations,
    sendConversationMessage,
    sendInquiryMessage,
    getClientInquiryBotQuestions,
    sendClientInquiryBotReply,
    initialInquiry,
  });

  const [filter, setFilter] = useState<ConversationFilter>(
    initialInquiry ? 'inquiry' : 'all',
  );
  const [search, setSearch] = useState('');

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const matchesFilter = filter === 'all' || conversation.kind === filter;
      const matchesSearch =
        !query ||
        getConversationSearchText(conversation, selectedStoreName).includes(
          query,
        );

      return matchesFilter && matchesSearch;
    });
  }, [conversations, filter, search, selectedStoreName]);

  const activeConversation =
    filteredConversations.find(
      (conversation) => conversation.id === selectedConversationId,
    ) ?? filteredConversations[0];

  const handleSendMessage = (text: string) => {
    if (!activeConversation || activeConversation.id === 'general-chat') {
      return;
    }

    sendMessage(activeConversation.id, text);
  };

  const directMessageCount = conversations.filter(
    (conversation) => conversation.kind === 'direct-message',
  ).length;
  const ticketCount = conversations.filter(
    (conversation) => conversation.kind === 'ticket',
  ).length;

  return (
    <Card
      variant="compact"
      className="mt-6 grid min-h-136 flex-1 overflow-hidden md:grid-cols-[minmax(17rem,0.95fr)_minmax(0,1.9fr)]"
    >
      <ConversationListPanel
        conversations={filteredConversations.map((conversation) =>
          toListEntry(conversation, selectedStoreName),
        )}
        selectedId={activeConversation?.id}
        search={search}
        filter={filter}
        filterOptions={[
          { value: 'all', label: 'All' },
          {
            value: 'direct-message',
            label: 'General Chat',
            count: directMessageCount,
          },
          {
            value: 'inquiry',
            label: 'Inquiry',
            count: conversations.filter(
              (conversation) => conversation.kind === 'inquiry',
            ).length,
          },
          { value: 'ticket', label: 'Tickets', count: ticketCount },
        ]}
        onSearchChange={setSearch}
        onFilterChange={setFilter}
        onSelectConversation={selectConversation}
      />

      {activeConversation ? (
        <ConversationChatPanel
          conversation={activeConversation}
          selectedStoreName={selectedStoreName}
          onSendMessage={handleSendMessage}
          quickQuestions={
            activeConversation.id === selectedConversationId &&
            activeConversation.kind === 'inquiry' &&
            !isLoadingQuickQuestions &&
            !isSendingBotReply
              ? quickQuestions.map(({ id, label }) => ({ id, label }))
              : []
          }
          onQuickQuestionSelect={sendBotQuestion}
        />
      ) : (
        <section className="flex min-h-88 min-w-0 items-center justify-center p-6 text-center">
          <p className="text-sm text-text-muted">
            Choose a conversation to view its messages.
          </p>
        </section>
      )}
    </Card>
  );
}
