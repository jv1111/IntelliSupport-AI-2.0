'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  DataTable,
  FilterTabs,
  SmallBadge,
  type DataTableColumn,
  type FilterTabOption,
} from '@intellisupport/ui';
import { ListToolbar } from '@/components/list-toolbar';
import { PageHeader } from '@/components/page-header';
import type {
  ClientSupportTicketRecord,
  ClientSupportTicketStatus,
} from '@/services/tickets/ticket-actions';

type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
type StatusFilter = 'all' | Exclude<TicketStatus, 'Closed'>;

const statusLabels: Record<ClientSupportTicketStatus, TicketStatus> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

function statusVariant(status: TicketStatus) {
  if (status === 'Open') return 'warning';
  if (status === 'In Progress') return 'info';
  if (status === 'Resolved') return 'success';
  return 'muted';
}

function formatUpdatedAt(value: string) {
  const updatedAt = new Date(value);

  if (Number.isNaN(updatedAt.getTime())) {
    return '—';
  }

  const differenceInSeconds = Math.round(
    (updatedAt.getTime() - Date.now()) / 1000,
  );

  const intervals: {
    unit: Intl.RelativeTimeFormatUnit;
    seconds: number;
  }[] = [
    { unit: 'year', seconds: 31536000 },
    { unit: 'month', seconds: 2592000 },
    { unit: 'week', seconds: 604800 },
    { unit: 'day', seconds: 86400 },
    { unit: 'hour', seconds: 3600 },
    { unit: 'minute', seconds: 60 },
  ];

  const relativeTime = new Intl.RelativeTimeFormat('en', {
    numeric: 'auto',
  });

  const interval = intervals.find(
    ({ seconds }) => Math.abs(differenceInSeconds) >= seconds,
  );

  if (!interval) {
    return relativeTime.format(differenceInSeconds, 'second');
  }

  return relativeTime.format(
    Math.round(differenceInSeconds / interval.seconds),
    interval.unit,
  );
}

const statusFilterOptions: readonly FilterTabOption<StatusFilter>[] = [
  { value: 'all', label: 'All' },
  { value: 'Open', label: 'Open' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
];

function createTicketColumns(
  storeName: string,
): DataTableColumn<ClientSupportTicketRecord>[] {
  return [
    {
      key: 'ticket-id',
      header: 'Ticket ID',
      cellClassName: 'whitespace-nowrap text-xs font-medium text-text-primary',
      renderCell: (ticket) => ticket.code,
    },
    {
      key: 'subject',
      header: 'Subject & Related Item',
      cellClassName: 'min-w-80',
      renderCell: (ticket) => (
        <>
          <p className="text-sm font-semibold text-text-primary">
            {ticket.subject}
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {ticket.productName ?? '—'}
          </p>
        </>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      cellClassName: 'whitespace-nowrap text-sm',
      renderCell: (ticket) => (
        <span
          className={
            ticket.priority === 'HIGH'
              ? 'font-medium text-danger'
              : 'text-text-label'
          }
        >
          {ticket.priority === 'HIGH' ? 'High' : 'Normal'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      renderCell: (ticket) => (
        <SmallBadge
          variant={statusVariant(statusLabels[ticket.status])}
          className="px-3 py-1 text-xs"
        >
          {statusLabels[ticket.status]}
        </SmallBadge>
      ),
    },
    {
      key: 'updated-at',
      header: 'Last Updated',
      cellClassName: 'whitespace-nowrap text-xs text-text-secondary',
      renderCell: (ticket) => formatUpdatedAt(ticket.updatedAt),
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'text-right',
      cellClassName: 'whitespace-nowrap text-right',
      renderCell: (ticket) => (
        <Link
          href={
            ticket.conversationId
              ? `/conversations/${encodeURIComponent(ticket.conversationId)}/${encodeURIComponent(storeName)}`
              : `/conversations/${encodeURIComponent(storeName)}`
          }
          className="rounded-md text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
        >
          Open Chat
        </Link>
      ),
    },
  ];
}

interface TicketPageContentProps {
  tickets: ClientSupportTicketRecord[];
  storeName: string;
}

export function TicketPageContent({
  tickets,
  storeName,
}: TicketPageContentProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery !== '' || status !== 'all';

  const visibleTickets = tickets.filter((ticket) => {
    const matchesStatus =
      status === 'all' || statusLabels[ticket.status] === status;

    const matchesQuery =
      normalizedQuery === '' ||
      ticket.code.toLowerCase().includes(normalizedQuery) ||
      (ticket.productName ?? '').toLowerCase().includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  const ticketColumns = createTicketColumns(storeName);

  return (
    <main className="flex-1">
      <div className="client-container py-6 sm:py-8">
        <PageHeader
          title="Support & Order Tickets"
          description="Track active service requests, provisioning statuses, and technical inquiries."
        />

        <ListToolbar
          searchLabel="Search tickets"
          searchPlaceholder="Search by ticket ID or item name"
          query={query}
          onQueryChange={setQuery}
        >
          <FilterTabs
            ariaLabel="Filter tickets by status"
            options={statusFilterOptions}
            value={status}
            onValueChange={setStatus}
          />
        </ListToolbar>

        <DataTable
          ariaLabel="Support and order tickets"
          columns={ticketColumns}
          rows={visibleTickets}
          getRowKey={(ticket) => ticket.id}
          className="mt-6"
          tableClassName="min-w-212.5"
          emptyState={
            isFiltering ? 'No tickets match your search.' : 'No tickets yet.'
          }
        />
      </div>
    </main>
  );
}
