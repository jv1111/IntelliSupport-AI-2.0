'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { Building2, Hash } from 'lucide-react';
import {
  Card,
  ChatBox,
  ConversationList,
  ConversationListToolbar,
  formatChatTime,
  type ConversationListEntry,
} from '@intellisupport/ui';
import { PageHeader } from '@/components/page-header';

const SELECTED_STORE_CHANGE_EVENT = 'selected-store-change';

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

type ConversationKind = 'direct-message' | 'ticket';
type ConversationFilter = 'all' | ConversationKind;
type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

interface ConversationMessage {
  author: 'contact' | 'customer';
  text: string;
  time: string;
}

interface Conversation {
  id: string;
  kind: ConversationKind;
  badgeLabel?: string;
  title: string;
  organization?: string;
  relatedItem?: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: TicketStatus;
  online?: boolean;
  messages: ConversationMessage[];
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
      conversation.kind === 'direct-message'
        ? selectedStoreName
        : conversation.title,
    subtitle:
      conversation.kind === 'ticket'
        ? `${conversation.relatedItem ?? 'Product or service'} · Support Ticket`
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
  initialTicketId,
}: {
  initialTicketId?: string;
}) {
  const selectedStoreName =
    useSyncExternalStore(
      subscribeToSelectedStore,
      getSelectedStoreSnapshot,
      getServerSelectedStoreSnapshot,
    ) || 'Whole Foods Market';

  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'general-chat',
      kind: 'direct-message',
      badgeLabel: 'General Chat',
      title: '',
      subtitle: '',
      preview: '',
      updatedAt: '',
      messages: [],
    },
  ]);
  const initialConversation = conversations.find(
    (conversation) => conversation.ticketId === initialTicketId,
  );
  const [selectedConversationId, setSelectedConversationId] = useState(
    initialConversation?.id ?? 'general-chat',
  );
  const [filter, setFilter] = useState<ConversationFilter>('all');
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

  function sendMessage(text: string) {
    if (!activeConversation) return;

    const time = formatChatTime();

    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === activeConversation.id
          ? {
              ...conversation,
              preview: text,
              updatedAt: 'Just now',
              messages: [
                ...conversation.messages,
                { author: 'customer', text, time },
              ],
            }
          : conversation,
      ),
    );
  }

  const directMessageCount = conversations.filter(
    (conversation) => conversation.kind === 'direct-message',
  ).length;
  const ticketCount = conversations.filter(
    (conversation) => conversation.kind === 'ticket',
  ).length;

  return (
    <main className="flex flex-1 flex-col">
      <div className="client-container flex flex-1 flex-col py-6 sm:py-8">
        <PageHeader
          title="Conversation"
          description="Direct messaging with account managers, vendors, and technical specialists."
        />

        <Card
          variant="compact"
          className="mt-6 grid min-h-136 flex-1 overflow-hidden md:grid-cols-[minmax(17rem,0.95fr)_minmax(0,1.9fr)]"
        >
          <aside
            aria-label="Conversation list"
            className="flex min-w-0 flex-col border-b border-border-subtle md:border-r md:border-b-0"
          >
            <ConversationListToolbar<ConversationFilter>
              search={search}
              filter={filter}
              filterOptions={[
                { value: 'all', label: 'All' },
                {
                  value: 'direct-message',
                  label: 'General Chat',
                  count: directMessageCount,
                },
                { value: 'ticket', label: 'Tickets', count: ticketCount },
              ]}
              onSearchChange={setSearch}
              onFilterChange={setFilter}
            />

            <div className="max-h-72 overflow-y-auto md:max-h-none md:flex-1">
              <ConversationList
                conversations={filteredConversations.map((conversation) =>
                  toListEntry(conversation, selectedStoreName),
                )}
                selectedId={activeConversation?.id}
                onSelectConversation={setSelectedConversationId}
              />
            </div>
          </aside>

          {activeConversation ? (
            <ChatBox
              key={activeConversation.id}
              ariaLabel={`Conversation with ${
                activeConversation.kind === 'ticket'
                  ? activeConversation.title
                  : selectedStoreName
              }`}
              title={
                activeConversation.kind === 'ticket'
                  ? activeConversation.title
                  : selectedStoreName
              }
              subtitle={
                activeConversation.kind === 'ticket'
                  ? activeConversation.relatedItem
                  : activeConversation.subtitle
              }
              badgeLabel={
                activeConversation.kind === 'ticket'
                  ? `Ticket ${activeConversation.ticketId ?? ''}`
                  : (activeConversation.badgeLabel ?? 'Direct Message')
              }
              icon={
                activeConversation.kind === 'ticket' ? (
                  <Hash size={20} aria-hidden="true" />
                ) : (
                  <Building2 size={19} aria-hidden="true" />
                )
              }
              online={
                activeConversation.kind === 'direct-message' &&
                activeConversation.online
              }
              status={
                activeConversation.ticketStatus
                  ? {
                      label: activeConversation.ticketStatus,
                      variant: statusVariant(activeConversation.ticketStatus),
                    }
                  : undefined
              }
              notice={
                activeConversation.kind === 'direct-message'
                  ? 'This is a direct message thread with your account manager.'
                  : `Ticket ${activeConversation.ticketId} · ${activeConversation.ticketStatus ?? 'Open'} · Conversation history`
              }
              messages={activeConversation.messages}
              placeholder="Type your message to the specialist..."
              className="min-h-128"
              onSendMessage={sendMessage}
            />
          ) : (
            <section className="flex min-h-88 min-w-0 items-center justify-center p-6 text-center">
              <p className="text-sm text-text-muted">
                Choose a conversation to view its messages.
              </p>
            </section>
          )}
        </Card>
      </div>
    </main>
  );
}
