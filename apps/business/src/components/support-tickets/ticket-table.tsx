'use client';

import type { ReactNode } from 'react';
import { MessageSquare } from 'lucide-react';

import {
  Button,
  Checkbox,
  DataTable,
  type DataTableColumn,
} from '@intellisupport/ui';

import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from '@/components/support-tickets/ticket-badges';
import type { SupportTicket } from '@/sample/support-tickets';

interface TicketTableProps {
  tickets: readonly SupportTicket[];
  selectedIds: ReadonlySet<string>;
  footer?: ReactNode;
  onToggleTicket: (ticketId: string) => void;
  onToggleAll: (checked: boolean) => void;
  onViewDetails: (ticket: SupportTicket) => void;
  onMessage: (ticket: SupportTicket) => void;
}

export function TicketTable({
  tickets,
  selectedIds,
  footer,
  onToggleTicket,
  onToggleAll,
  onViewDetails,
  onMessage,
}: TicketTableProps) {
  const selectedOnPage = tickets.filter((ticket) =>
    selectedIds.has(ticket.id),
  ).length;
  const allSelected = tickets.length > 0 && selectedOnPage === tickets.length;
  const someSelected = selectedOnPage > 0 && !allSelected;

  const columns: DataTableColumn<SupportTicket>[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          aria-label="Select all tickets on this page"
          checked={allSelected}
          indeterminate={someSelected}
          onChange={(event) => onToggleAll(event.target.checked)}
        />
      ),
      renderCell: (ticket) => (
        <Checkbox
          aria-label={`Select ${ticket.code}`}
          checked={selectedIds.has(ticket.id)}
          onChange={() => onToggleTicket(ticket.id)}
        />
      ),
    },
    {
      key: 'code',
      header: 'Ticket ID',
      renderCell: (ticket) => (
        <span className="text-xs font-medium whitespace-nowrap text-text-secondary">
          #{ticket.code}
        </span>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      renderCell: (ticket) => (
        <p className="min-w-40 text-xs font-semibold text-text-primary">
          {ticket.subject}
        </p>
      ),
    },
    {
      key: 'product',
      header: 'Related Product',
      renderCell: (ticket) => (
        <p className="min-w-32 text-xs text-text-secondary">
          {ticket.productName}
        </p>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      renderCell: (ticket) => (
        <TicketPriorityBadge priority={ticket.priority} />
      ),
    },
    {
      key: 'status',
      header: 'Status',
      renderCell: (ticket) => <TicketStatusBadge status={ticket.status} />,
    },
    {
      key: 'updatedAt',
      header: 'Last Updated',
      renderCell: (ticket) => (
        <span className="text-xs whitespace-nowrap text-text-secondary">
          {ticket.updatedAt}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      renderCell: (ticket) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-lg px-2.5 text-2xs"
            aria-label={`View details for ${ticket.code}`}
            onClick={() => onViewDetails(ticket)}
          >
            View Details
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="rounded-lg"
            aria-label={`Message about ${ticket.code}`}
            onClick={() => onMessage(ticket)}
          >
            <MessageSquare size={15} aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      ariaLabel="Support tickets"
      columns={columns}
      rows={tickets}
      getRowKey={(ticket) => ticket.id}
      getRowClassName={(ticket) =>
        selectedIds.has(ticket.id) ? 'bg-brand-50/60' : undefined
      }
      tableClassName="min-w-190"
      emptyState="No tickets match your filters."
      footer={footer}
    />
  );
}
