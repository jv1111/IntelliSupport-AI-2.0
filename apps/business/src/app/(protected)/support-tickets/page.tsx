'use client';

import { useMemo, useState } from 'react';

import {
  Button,
  ErrorMessage,
  Pagination,
  formatChatTime,
} from '@intellisupport/ui';

import { CreateTicketFromConversationModal } from '@/components/support-tickets/create-ticket-from-conversation-modal';
import { SupportTicketsHeader } from '@/components/support-tickets/support-tickets-header';
import {
  TicketBulkEditPanel,
  type TicketBulkEditValues,
} from '@/components/support-tickets/ticket-bulk-edit-panel';
import {
  TicketFilterBar,
  type TicketPriorityFilter,
  type TicketSort,
  type TicketStatusFilter,
} from '@/components/support-tickets/ticket-filter-bar';
import { TicketStats } from '@/components/support-tickets/ticket-stats';
import { TicketChatBox } from '@/components/support-tickets/ticket-chat-box';
import { TicketTable } from '@/components/support-tickets/ticket-table';
import { useBusinessConversations } from '@/hooks/use-business-conversations';
import { useSupportTickets } from '@/hooks/use-support-tickets';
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
import {
  supportTicketPriorityFromApi,
  supportTicketPriorityToApi,
  supportTicketStatusFromApi,
  supportTicketStatusToApi,
} from '@/services/support-tickets/constants';
import type {
  SupportTicket,
  SupportTicketPriority,
  SupportTicketRecord,
} from '@/services/support-tickets/types';

const PAGE_SIZE = 5;

const PRIORITY_RANK: Record<SupportTicketPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function toSupportTicket(record: SupportTicketRecord): SupportTicket {
  const updatedAt = new Date(record.updatedAt);

  return {
    id: record.id,
    code: record.code,
    subject: record.subject,
    productName: record.productName ?? '—',
    priority: supportTicketPriorityFromApi(record.priority),
    status: supportTicketStatusFromApi(record.status),
    updatedAt: formatChatTime(updatedAt),
    updatedAtTimestamp: updatedAt.getTime(),
    conversationId: record.conversationId,
    customerName: record.customerName,
    customerEmail: record.customerEmail,
  };
}

export default function SupportTicketsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] =
    useState<TicketPriorityFilter>('all');
  const [sort, setSort] = useState<TicketSort>('latest');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [chatTicketId, setChatTicketId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [createTicketError, setCreateTicketError] = useState<string | null>(
    null,
  );
  const [conversationSearch, setConversationSearch] = useState('');
  const [selectedConversationId, setSelectedConversationId] =
    useState<string>();

  const { conversations, selectConversation, sendMessage } =
    useBusinessConversations({
      getConversations,
      getConversation,
      sendAgentConversationMessage,
      sendGeneralChatMessage,
    });

  const {
    tickets: ticketRecords,
    loadError: ticketLoadError,
    createTicket,
    updateTicket,
    deleteTicket,
  } = useSupportTickets({
    getSupportTickets: getBusinessSupportTickets,
    createSupportTicket: createBusinessSupportTicket,
    updateSupportTicket: updateBusinessSupportTicket,
    deleteSupportTicket: deleteBusinessSupportTicket,
  });

  const tickets = useMemo(
    () => (ticketRecords ?? []).map(toSupportTicket),
    [ticketRecords],
  );

  const counts = useMemo(
    () => ({
      total: tickets.length,
      open: tickets.filter((ticket) => ticket.status === 'open').length,
      inProgress: tickets.filter((ticket) => ticket.status === 'in-progress')
        .length,
      resolved: tickets.filter((ticket) => ticket.status === 'resolved').length,
      closed: tickets.filter((ticket) => ticket.status === 'closed').length,
    }),
    [tickets],
  );

  const visibleTickets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    const matching = tickets.filter((ticket) => {
      const matchesStatus =
        statusFilter === 'all' || ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === 'all' || ticket.priority === priorityFilter;

      const matchesQuery =
        query.length === 0 ||
        [
          ticket.code,
          ticket.subject,
          ticket.productName,
          ticket.customerName ?? '',
          ticket.customerEmail ?? '',
        ]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query);

      return matchesStatus && matchesPriority && matchesQuery;
    });

    if (sort === 'oldest') {
      return [...matching].sort(
        (a, b) => (a.updatedAtTimestamp ?? 0) - (b.updatedAtTimestamp ?? 0),
      );
    }

    if (sort === 'priority') {
      return [...matching].sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
      );
    }

    return [...matching].sort(
      (a, b) => (b.updatedAtTimestamp ?? 0) - (a.updatedAtTimestamp ?? 0),
    );
  }, [tickets, search, statusFilter, priorityFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(visibleTickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageTickets = visibleTickets.slice(pageStart, pageStart + PAGE_SIZE);

  const selectedTickets = tickets.filter((ticket) =>
    selectedIds.has(ticket.id),
  );

  const chatTicket = tickets.find((ticket) => ticket.id === chatTicketId);

  const chatConversation = chatTicket?.conversationId
    ? conversations.find(
        (conversation) => conversation.id === chatTicket.conversationId,
      )
    : undefined;

  const existingConversationIds = useMemo(
    () =>
      new Set(
        tickets
          .map((ticket) => ticket.conversationId)
          .filter((id): id is string => Boolean(id)),
      ),
    [tickets],
  );

  const conversationsWithoutTicket = useMemo(
    () =>
      ticketRecords === null
        ? []
        : conversations.filter(
            (conversation) => !existingConversationIds.has(conversation.id),
          ),
    [ticketRecords, conversations, existingConversationIds],
  );

  const filteredConversations = useMemo(() => {
    const query = conversationSearch.trim().toLocaleLowerCase();

    if (query.length === 0) return conversationsWithoutTicket;

    return conversationsWithoutTicket.filter((conversation) =>
      [conversation.title, conversation.subtitle, conversation.preview]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [conversationsWithoutTicket, conversationSearch]);

  const selectedConversation =
    filteredConversations.find(
      (conversation) => conversation.id === selectedConversationId,
    ) ?? filteredConversations[0];

  const paginationSummary =
    visibleTickets.length === 0
      ? 'No tickets found'
      : `Showing ${pageStart + 1}-${pageStart + pageTickets.length} of ${visibleTickets.length} tickets`;

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: TicketStatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handlePriorityChange = (value: TicketPriorityFilter) => {
    setPriorityFilter(value);
    setPage(1);
  };

  const handleSortChange = (value: TicketSort) => {
    setSort(value);
    setPage(1);
  };

  const handleToggleTicket = (ticketId: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (next.has(ticketId)) {
        next.delete(ticketId);
      } else {
        next.add(ticketId);
      }

      return next;
    });
  };

  const handleToggleAll = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);

      for (const ticket of pageTickets) {
        if (checked) {
          next.add(ticket.id);
        } else {
          next.delete(ticket.id);
        }
      }

      return next;
    });
  };

  const handleUpdateSelected = async (
    values: TicketBulkEditValues,
  ): Promise<string | null> => {
    for (const ticket of selectedTickets) {
      const error = await updateTicket(ticket.id, {
        status: supportTicketStatusToApi(values.status),
        priority: supportTicketPriorityToApi(values.priority),
      });

      if (error) return error;
    }

    setSelectedIds(new Set());
    return null;
  };

  const handleDeleteSelected = async (): Promise<string | null> => {
    for (const ticket of selectedTickets) {
      const error = await deleteTicket(ticket.id);

      if (error) return error;

      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(ticket.id);
        return next;
      });
    }

    return null;
  };

  const handleCreateTicket = () => {
    setCreateTicketError(null);
    setConversationSearch('');

    const firstConversation = conversationsWithoutTicket[0];

    setSelectedConversationId(firstConversation?.id);

    if (firstConversation) {
      selectConversation(firstConversation.id);
    }

    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateTicketError(null);
  };

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    selectConversation(conversationId);
  };

  const handleConfirmCreateTicket = async () => {
    if (!selectedConversation || isCreatingTicket) return;

    setIsCreatingTicket(true);
    setCreateTicketError(null);

    const subject =
      selectedConversation.preview.trim() ||
      (selectedConversation.kind === 'inquiry'
        ? selectedConversation.subtitle
        : 'Customer support request');

    try {
      const error = await createTicket({
        subject,
        conversationId: selectedConversation.id,
      });

      if (error) {
        setCreateTicketError(error);
        return;
      }
      setSelectedIds(new Set());
      setPage(1);
      setIsCreateModalOpen(false);
    } catch (error) {
      console.error('Support ticket operation failed.', error);
      setCreateTicketError(
        'Unable to create the support ticket. Please try again.',
      );
    } finally {
      setIsCreatingTicket(false);
    }
  };

  const handleOpenChat = (ticket: SupportTicket) => {
    if (!ticket.conversationId) {
      console.warn('This ticket is not linked to a conversation.', ticket.id);
      return;
    }

    setChatTicketId(ticket.id);
    selectConversation(ticket.conversationId);
  };

  const handleCloseChat = () => {
    setChatTicketId(null);
  };

  const handleSendChatMessage = (text: string) => {
    if (!chatTicket?.conversationId) return;

    sendMessage(chatTicket.conversationId, text);
  };

  return (
    <div className="flex h-full flex-col">
      <SupportTicketsHeader />

      <main className="min-h-0 flex-1 overflow-y-auto bg-surface-subtle/40 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <section aria-labelledby="support-tickets-heading">
            <h1
              id="support-tickets-heading"
              className="text-lg font-semibold text-text-primary"
            >
              Support Tickets
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Track, manage, and resolve customer support requests and issues.
            </p>
          </section>

          <Button size="sm" onClick={handleCreateTicket}>
            Create Support Ticket
          </Button>
        </div>

        <ErrorMessage
          message={ticketLoadError}
          variant="banner"
          className="mt-4"
        />

        <div className="mt-5">
          <TicketStats counts={counts} />
        </div>

        <div className="mt-6">
          <TicketFilterBar
            search={search}
            status={statusFilter}
            priority={priorityFilter}
            sort={sort}
            onSearchChange={handleSearchChange}
            onStatusChange={handleStatusChange}
            onPriorityChange={handlePriorityChange}
            onSortChange={handleSortChange}
          />
        </div>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <TicketTable
            tickets={pageTickets}
            selectedIds={selectedIds}
            footer={
              <Pagination
                page={currentPage}
                pageCount={pageCount}
                summary={paginationSummary}
                onPageChange={setPage}
              />
            }
            onToggleTicket={handleToggleTicket}
            onToggleAll={handleToggleAll}
            onMessage={handleOpenChat}
          />

          <TicketBulkEditPanel
            key={selectedTickets.map((ticket) => ticket.id).join(',')}
            selectedTickets={selectedTickets}
            onUpdate={handleUpdateSelected}
            onDelete={handleDeleteSelected}
          />
        </div>
      </main>

      {chatTicket && (
        <TicketChatBox
          key={chatTicket.id}
          ticket={chatTicket}
          messages={chatConversation?.messages ?? []}
          onSendMessage={handleSendChatMessage}
          onClose={handleCloseChat}
        />
      )}

      <CreateTicketFromConversationModal
        open={isCreateModalOpen}
        conversations={filteredConversations}
        selectedConversation={selectedConversation}
        isLoading={isCreatingTicket}
        errorMessage={createTicketError}
        search={conversationSearch}
        onSearchChange={setConversationSearch}
        onSelectConversation={handleSelectConversation}
        onConfirm={handleConfirmCreateTicket}
        onClose={handleCloseCreateModal}
      />
    </div>
  );
}
