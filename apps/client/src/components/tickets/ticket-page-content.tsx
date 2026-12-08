'use client';

import Link from 'next/link';
import {
  DataTable,
  SmallBadge,
  type DataTableColumn,
} from '@intellisupport/ui';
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
  return (
    <main className="flex-1">
      <div className="client-container py-6 sm:py-8">
        <PageHeader
          title="Support & Order Tickets"
          description="Track active service requests, provisioning statuses, and technical inquiries."
        />

        <DataTable
          ariaLabel="Support and order tickets"
          columns={ticketColumns}
          rows={supportTickets}
          getRowKey={(ticket) => ticket.id}
          className="mt-6"
          tableClassName="min-w-212.5"
          emptyState="No tickets yet."
        />
      </div>
    </main>
  );
}
