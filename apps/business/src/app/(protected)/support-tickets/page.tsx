'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';

import { Button, Pagination, formatChatTime } from '@intellisupport/ui';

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
import { businessConversations } from '@/sample/conversations';
import {
  supportTicketMessages,
  supportTickets,
  type SupportTicket,
  type SupportTicketPriority,
} from '@/sample/support-tickets';

const PAGE_SIZE = 5;

const PRIORITY_RANK: Record<SupportTicketPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const conversationsWithoutTicket = businessConversations.filter(
  (conversation) => conversation.kind !== 'ticket',
);

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState(supportTickets);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] =
    useState<TicketPriorityFilter>('all');
  const [sort, setSort] = useState<TicketSort>('latest');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [chatTicketId, setChatTicketId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState(supportTicketMessages);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [conversationSearch, setConversationSearch] = useState('');
  const [selectedConversationId, setSelectedConversationId] =
    useState<string>();

  const counts = useMemo(
    () => ({
      total: tickets.length,
      open: tickets.filter((ticket) => ticket.status === 'open').length,
      inProgress: tickets.filter((ticket) => ticket.status === 'in-progress')
        .length,
      resolved: tickets.filter((ticket) => ticket.status === 'resolved').length,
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
        [ticket.code, ticket.subject, ticket.productName]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query);

      return matchesStatus && matchesPriority && matchesQuery;
    });

    if (sort === 'oldest') {
      return [...matching].reverse();
    }

    if (sort === 'priority') {
      return [...matching].sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
      );
    }

    return matching;
  }, [tickets, search, statusFilter, priorityFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(visibleTickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageTickets = visibleTickets.slice(pageStart, pageStart + PAGE_SIZE);

  const selectedTickets = tickets.filter((ticket) =>
    selectedIds.has(ticket.id),
  );

  const chatTicket = tickets.find((ticket) => ticket.id === chatTicketId);

  const filteredConversations = useMemo(() => {
    const query = conversationSearch.trim().toLocaleLowerCase();

    if (query.length === 0) return conversationsWithoutTicket;

    return conversationsWithoutTicket.filter((conversation) =>
      [conversation.title, conversation.subtitle, conversation.preview]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [conversationSearch]);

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

  const handleUpdateSelected = (values: TicketBulkEditValues) => {
    setTickets((current) =>
      current.map((ticket) =>
        selectedIds.has(ticket.id)
          ? { ...ticket, ...values, updatedAt: 'Just now' }
          : ticket,
      ),
    );
  };

  const handleDeleteSelected = () => {
    setTickets((current) =>
      current.filter((ticket) => !selectedIds.has(ticket.id)),
    );
    setSelectedIds(new Set());
  };

  const handleCreateTicket = () => {
    setConversationSearch('');
    setSelectedConversationId(conversationsWithoutTicket[0]?.id);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
  };

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
  };

  const handleConfirmCreateTicket = () => {
    setIsCreateModalOpen(false);
  };

  const handleViewTicket = () => {};

  const handleOpenChat = (ticket: SupportTicket) => {
    setChatTicketId(ticket.id);
  };

  const handleCloseChat = () => {
    setChatTicketId(null);
  };

  const handleSendChatMessage = (text: string) => {
    if (!chatTicket) return;

    setChatMessages((current) => ({
      ...current,
      [chatTicket.id]: [
        ...(current[chatTicket.id] ?? []),
        { author: 'customer', text, time: formatChatTime() },
      ],
    }));
  };

  const handleExport = () => {};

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

          <Button
            size="sm"
            leftIcon={<Plus size={16} />}
            onClick={handleCreateTicket}
          >
            Create Support Ticket
          </Button>
        </div>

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
            onExport={handleExport}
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
            onViewDetails={handleViewTicket}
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
          messages={chatMessages[chatTicket.id] ?? []}
          onSendMessage={handleSendChatMessage}
          onClose={handleCloseChat}
        />
      )}

      <CreateTicketFromConversationModal
        open={isCreateModalOpen}
        conversations={filteredConversations}
        selectedConversation={selectedConversation}
        search={conversationSearch}
        onSearchChange={setConversationSearch}
        onSelectConversation={handleSelectConversation}
        onConfirm={handleConfirmCreateTicket}
        onClose={handleCloseCreateModal}
      />
    </div>
  );
}
