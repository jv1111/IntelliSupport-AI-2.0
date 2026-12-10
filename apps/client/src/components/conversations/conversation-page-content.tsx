'use client';

import { useMemo, useState } from 'react';
import { Building2, Hash } from 'lucide-react';
import {
  Card,
  ChatBox,
  FilterTabs,
  formatChatTime,
  SearchInput,
  SmallBadge,
} from '@intellisupport/ui';
import { PageHeader } from '@/components/page-header';
import {
  sampleConversations,
  type ConversationKind,
  type ConversationSample,
} from '@/sample/conversations';
import type { TicketStatus } from '@/sample/tickets';

type ConversationFilter = 'all' | ConversationKind;

function statusVariant(status: TicketStatus) {
  if (status === 'Open') return 'warning';
  if (status === 'In Progress') return 'info';
  return 'success';
}

function getConversationSearchText(conversation: ConversationSample) {
  return [
    conversation.title,
    conversation.organization,
    conversation.relatedItem,
    conversation.subtitle,
    conversation.ticketId,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function ConversationPageContent({
  initialTicketId,
}: {
  initialTicketId?: string;
}) {
  const [conversations, setConversations] = useState(sampleConversations);
  const initialConversation = conversations.find(
    (conversation) => conversation.ticketId === initialTicketId,
  );
  const [selectedConversationId, setSelectedConversationId] = useState(
    initialConversation?.id ?? 'direct-stratos-systems',
  );
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [search, setSearch] = useState('');

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const matchesFilter = filter === 'all' || conversation.kind === filter;
      const matchesSearch =
        !query || getConversationSearchText(conversation).includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [conversations, filter, search]);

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
            <div className="ui-divider-border-b space-y-3 p-3.5 sm:p-4">
              <SearchInput
                aria-label="Filter conversations"
                placeholder="Filter conversations..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                size="sm"
                containerClassName="w-full"
                className="text-xs"
              />

              <FilterTabs<ConversationFilter>
                ariaLabel="Conversation type"
                options={[
                  { value: 'all', label: 'All' },
                  {
                    value: 'direct-message',
                    label: 'Direct Messages',
                    count: directMessageCount,
                  },
                  { value: 'ticket', label: 'Tickets', count: ticketCount },
                ]}
                value={filter}
                onValueChange={setFilter}
              />
            </div>

            <div className="max-h-72 overflow-y-auto md:max-h-none md:flex-1">
              {filteredConversations.length > 0 ? (
                <ul className="m-0 list-none p-0">
                  {filteredConversations.map((conversation) => {
                    const isSelected =
                      activeConversation?.id === conversation.id;
                    const isTicket = conversation.kind === 'ticket';

                    return (
                      <li key={conversation.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            setSelectedConversationId(conversation.id)
                          }
                          className={[
                            'flex w-full min-w-0 gap-3 border-b border-border-subtle px-3.5 py-3.5 text-left transition-colors sm:px-4',
                            'focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none focus-visible:ring-inset',
                            isSelected
                              ? 'bg-brand-50/70 shadow-[inset_3px_0_0_var(--color-brand-600)]'
                              : 'hover:bg-surface-hover',
                          ].join(' ')}
                        >
                          <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-text-secondary">
                            {isTicket ? (
                              <Hash size={20} aria-hidden="true" />
                            ) : (
                              <Building2 size={19} aria-hidden="true" />
                            )}
                            {conversation.online && (
                              <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500" />
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="flex min-w-0 items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-1.5">
                                {isTicket && conversation.ticketId && (
                                  <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-3xs font-semibold text-text-label">
                                    #{conversation.ticketId}
                                  </span>
                                )}
                                {isTicket && conversation.ticketStatus ? (
                                  <SmallBadge
                                    variant={statusVariant(
                                      conversation.ticketStatus,
                                    )}
                                    className="shrink-0 px-2 py-0.5 text-3xs"
                                  >
                                    {conversation.ticketStatus}
                                  </SmallBadge>
                                ) : (
                                  <SmallBadge
                                    variant="muted"
                                    className="shrink-0 px-2 py-0.5 text-3xs"
                                  >
                                    Direct Message
                                  </SmallBadge>
                                )}
                              </span>
                              <span className="shrink-0 text-3xs text-text-muted">
                                {conversation.updatedAt}
                              </span>
                            </span>

                            <span className="mt-1 block truncate text-sm font-semibold text-text-primary">
                              {conversation.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-text-secondary">
                              {conversation.kind === 'ticket'
                                ? `${conversation.relatedItem ?? 'Product or service'} · Support Ticket`
                                : conversation.subtitle}
                            </span>
                            <span className="mt-1 block truncate text-xs text-text-label">
                              {conversation.preview}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-text-muted">
                  No conversations match your search.
                </p>
              )}
            </div>
          </aside>

          {activeConversation ? (
            <ChatBox
              key={activeConversation.id}
              ariaLabel={`Conversation with ${activeConversation.title}`}
              title={
                activeConversation.kind === 'ticket'
                  ? activeConversation.title
                  : (activeConversation.organization ??
                    activeConversation.title)
              }
              subtitle={
                activeConversation.kind === 'ticket'
                  ? activeConversation.relatedItem
                  : activeConversation.subtitle
              }
              badgeLabel={
                activeConversation.kind === 'ticket'
                  ? `Ticket ${activeConversation.ticketId ?? ''}`
                  : 'Direct Message'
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
