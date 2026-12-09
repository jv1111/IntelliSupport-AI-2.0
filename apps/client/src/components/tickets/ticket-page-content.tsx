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
import {
  supportTickets,
  type SupportTicketSample,
  type TicketStatus,
} from '@/sample/tickets';

function statusVariant(status: TicketStatus) {
  if (status === 'Open') return 'warning';
  if (status === 'In Progress') return 'info';
  return 'success';
}

type StatusFilter = 'all' | TicketStatus;

const statusFilterOptions: readonly FilterTabOption<StatusFilter>[] = [
  { value: 'all', label: 'All' },
  { value: 'Open', label: 'Open' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
];

const ticketColumns: DataTableColumn<SupportTicketSample>[] = [
  {
    key: 'ticket-id',
    header: 'Ticket ID',
    cellClassName: 'whitespace-nowrap text-xs font-medium text-text-primary',
    renderCell: (ticket) => ticket.id,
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
          {ticket.relatedItem}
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
          ticket.priority === 'High'
            ? 'font-medium text-danger'
            : 'text-text-label'
        }
      >
        {ticket.priority}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    cellClassName: 'whitespace-nowrap',
    renderCell: (ticket) => (
      <SmallBadge
        variant={statusVariant(ticket.status)}
        className="px-3 py-1 text-xs"
      >
        {ticket.status}
      </SmallBadge>
    ),
  },
  {
    key: 'updated-at',
    header: 'Last Updated',
    cellClassName: 'whitespace-nowrap text-xs text-text-secondary',
    renderCell: (ticket) => ticket.updatedAt,
  },
  {
    key: 'action',
    header: 'Action',
    headerClassName: 'text-right',
    cellClassName: 'whitespace-nowrap text-right',
    renderCell: (ticket) => (
      <Link
        href={`/conversations?ticket=${encodeURIComponent(ticket.id)}`}
        className="rounded-md text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
      >
        Open Chat
      </Link>
    ),
  },
];

export function TicketPageContent() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery !== '' || status !== 'all';

  const visibleTickets = supportTickets.filter(
    (ticket) =>
      (status === 'all' || ticket.status === status) &&
      (normalizedQuery === '' ||
        ticket.id.toLowerCase().includes(normalizedQuery) ||
        ticket.relatedItem.toLowerCase().includes(normalizedQuery)),
  );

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
