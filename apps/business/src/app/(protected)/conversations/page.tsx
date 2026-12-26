'use client';

import { useMemo, useState } from 'react';
import { Building2, Hash } from 'lucide-react';

import {
  Card,
  ChatBox,
  ConversationList,
  ConversationListToolbar,
  type ChatBoxStatus,
  type ConversationKind,
  type ConversationListEntry,
  type FilterTabOption,
} from '@intellisupport/ui';

import { ConversationHeader } from '@/components/conversations/conversation-header';
import { ClosedTicketNotice } from '@/components/conversations/closed-ticket-notice';
import { CreateTicketAction } from '@/components/conversations/create-ticket-action';
import { TicketActions } from '@/components/conversations/ticket-actions';
import {
  getConversation,
  getConversations,
} from '@/services/conversations/conversation-queries';
import {
  sendAgentConversationMessage,
  sendGeneralChatMessage,
} from '@/services/conversations/conversation-actions';
import {
  createBusinessSupportTicket,
  deleteBusinessSupportTicket,
  getBusinessSupportTickets,
  updateBusinessSupportTicket,
} from '@/services/support-tickets/support-ticket-actions';
import { getSupportTicketApiStatusLabel } from '@/services/support-tickets/constants';
import {
  useBusinessConversations,
  type BusinessConversation,
  type ConversationTicketStatus,
} from '@/hooks/use-business-conversations';
import { useSupportTickets } from '@/hooks/use-support-tickets';

type ConversationFilter = 'all' | 'closed' | ConversationKind;

function matchesConversationFilter(
  conversation: BusinessConversation,
  filter: ConversationFilter,
) {
  if (filter === 'all') return true;

  const isClosed = conversation.ticketStatus === 'Closed';

  if (filter === 'closed') return isClosed;

  return !isClosed && conversation.kind === filter;
}

function getTicketSubject(conversation: BusinessConversation) {
  return conversation.kind === 'inquiry'
    ? conversation.subtitle
    : `General Chat with ${conversation.title}`;
}

function getStatus(
  status?: ConversationTicketStatus,
): ChatBoxStatus | undefined {
  if (!status) return undefined;
  if (status === 'Open') return { label: status, variant: 'warning' };
  if (status === 'In Progress') return { label: status, variant: 'info' };
  if (status === 'Closed') return { label: status, variant: 'muted' };
  return { label: status, variant: 'success' };
}

function getSearchText(conversation: BusinessConversation) {
  return [
    conversation.title,
    conversation.subtitle,
    conversation.preview,
    conversation.ticketId,
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();
}

function toListEntry(
  conversation: BusinessConversation,
): ConversationListEntry {
  return {
    id: conversation.id,
    kind: conversation.kind,
    badgeLabel:
      conversation.kind === 'ticket'
        ? 'Ticket'
        : conversation.kind === 'inquiry'
          ? 'Inquiry'
          : 'General Chat',
    title: conversation.title,
    subtitle: conversation.subtitle,
    preview: conversation.preview,
    updatedAt: conversation.updatedAt,
    ticketId: conversation.ticketId,
    status: getStatus(conversation.ticketStatus),
    online: conversation.online,
  };
}

export default function ConversationsPage() {
  const {
    conversations: chatConversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
  } = useBusinessConversations({
    getConversations,
    getConversation,
    sendAgentConversationMessage,
    sendGeneralChatMessage,
  });

  const { tickets, ticketsByConversation, createTicket, updateTicket } =
    useSupportTickets({
      getSupportTickets: getBusinessSupportTickets,
      createSupportTicket: createBusinessSupportTicket,
      updateSupportTicket: updateBusinessSupportTicket,
      deleteSupportTicket: deleteBusinessSupportTicket,
    });

  const conversations = useMemo<BusinessConversation[]>(
    () =>
      chatConversations.map((conversation) => {
        const ticket = ticketsByConversation.get(conversation.id);

        return ticket
          ? {
              ...conversation,
              kind: 'ticket',
              ticketId: ticket.code,
              ticketStatus: getSupportTicketApiStatusLabel(ticket.status),
            }
          : conversation;
      }),
    [chatConversations, ticketsByConversation],
  );

  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [search, setSearch] = useState('');

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return conversations.filter((conversation) => {
      const matchesFilter = matchesConversationFilter(conversation, filter);
      const matchesQuery =
        query.length === 0 || getSearchText(conversation).includes(query);

      return matchesFilter && matchesQuery;
    });
  }, [conversations, filter, search]);

  const activeConversation =
    filteredConversations.find(
      (conversation) => conversation.id === selectedConversationId,
    ) ?? filteredConversations[0];

  const generalChatCount = conversations.filter(
    (conversation) => conversation.kind === 'direct-message',
  ).length;

  const inquiryCount = conversations.filter(
    (conversation) => conversation.kind === 'inquiry',
  ).length;

  const ticketCount = conversations.filter((conversation) =>
    matchesConversationFilter(conversation, 'ticket'),
  ).length;

  const closedCount = conversations.filter((conversation) =>
    matchesConversationFilter(conversation, 'closed'),
  ).length;

  const filterOptions: FilterTabOption<ConversationFilter>[] = [
    { value: 'all', label: 'All' },
    {
      value: 'direct-message',
      label: 'General Chat',
      count: generalChatCount,
    },
    {
      value: 'inquiry',
      label: 'Inquiry',
      count: inquiryCount,
    },
    { value: 'ticket', label: 'Tickets', count: ticketCount },
    { value: 'closed', label: 'Closed', count: closedCount },
  ];

  const activeTicket = activeConversation
    ? ticketsByConversation.get(activeConversation.id)
    : undefined;

  const handleSendMessage = (text: string) => {
    if (!activeConversation || activeTicket?.status === 'CLOSED') return;

    sendMessage(activeConversation.id, text);
  };

  return (
    <div className="flex h-full flex-col">
      <ConversationHeader />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-subtle/40">
        <div className="px-6 pt-5 pb-4">
          <h1 className="text-lg font-semibold text-text-primary">Messages</h1>

          <p className="mt-0.5 text-sm text-text-secondary">
            General chats, product inquiries, and support ticket threads with
            your customers.
          </p>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-6">
          <Card
            variant="compact"
            className="grid min-h-136 flex-1 overflow-hidden md:grid-cols-[minmax(17rem,0.95fr)_minmax(0,1.9fr)]"
          >
            <aside
              aria-label="Conversation list"
              className="flex min-w-0 flex-col border-b border-border-subtle md:border-r md:border-b-0"
            >
              <ConversationListToolbar<ConversationFilter>
                search={search}
                filter={filter}
                filterOptions={filterOptions}
                onSearchChange={setSearch}
                onFilterChange={setFilter}
              />

              <div className="max-h-72 overflow-y-auto md:max-h-none md:flex-1">
                <ConversationList
                  conversations={filteredConversations.map(toListEntry)}
                  selectedId={activeConversation?.id}
                  onSelectConversation={selectConversation}
                />
              </div>
            </aside>

            {activeConversation ? (
              <ChatBox
                key={activeConversation.id}
                ariaLabel={`Conversation with ${activeConversation.title}`}
                title={activeConversation.title}
                subtitle={activeConversation.subtitle}
                badgeLabel={
                  activeConversation.kind === 'ticket'
                    ? `Ticket ${activeConversation.ticketId ?? ''}`
                    : activeConversation.kind === 'inquiry'
                      ? 'Inquiry'
                      : 'General Chat'
                }
                icon={
                  activeConversation.kind === 'ticket' ? (
                    <Hash size={20} aria-hidden="true" />
                  ) : (
                    <Building2 size={19} aria-hidden="true" />
                  )
                }
                online={activeConversation.online}
                headerAction={
                  activeTicket ? (
                    <TicketActions
                      status={activeTicket.status}
                      priority={activeTicket.priority}
                      onPriorityChange={(priority) =>
                        updateTicket(activeTicket.id, { priority })
                      }
                      onStatusChange={(status) =>
                        updateTicket(activeTicket.id, { status })
                      }
                    />
                  ) : tickets ? (
                    <CreateTicketAction
                      customerName={activeConversation.title}
                      onConfirm={() =>
                        createTicket({
                          conversationId: activeConversation.id,
                          subject: getTicketSubject(activeConversation),
                        })
                      }
                    />
                  ) : undefined
                }
                messages={activeConversation.messages}
                footer={
                  activeTicket?.status === 'CLOSED' ? (
                    <ClosedTicketNotice />
                  ) : undefined
                }
                placeholder="Type your reply to the customer..."
                className="min-h-128"
                onSendMessage={handleSendMessage}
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
    </div>
  );
}
