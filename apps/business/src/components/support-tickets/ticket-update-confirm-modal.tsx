'use client';

import { ArrowRight, Info } from 'lucide-react';

import { Card, ConfirmationModal, SmallBadge } from '@intellisupport/ui';

import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from '@/components/support-tickets/ticket-badges';
import type {
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@/services/support-tickets/types';

interface TicketUpdateConfirmModalProps {
  open: boolean;
  tickets: readonly SupportTicket[];
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  isLoading?: boolean;
  errorMessage?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function TicketUpdateConfirmModal({
  open,
  tickets,
  status,
  priority,
  isLoading = false,
  errorMessage,
  onConfirm,
  onClose,
}: TicketUpdateConfirmModalProps) {
  const count = tickets.length;
  const noun = count === 1 ? 'ticket' : 'tickets';

  return (
    <ConfirmationModal
      open={open}
      layout="detailed"
      title="Confirm Ticket Update"
      description="Review the summary of affected tickets and changes before updating."
      confirmLabel={isLoading ? 'Updating...' : 'Confirm Update'}
      isLoading={isLoading}
      errorMessage={errorMessage}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-primary">
          Summary of Affected Tickets
        </h3>
        <SmallBadge variant="active">
          {count} {count === 1 ? 'Ticket' : 'Tickets'} Selected
        </SmallBadge>
      </div>

      <Card variant="compact" className="mt-3 overflow-hidden rounded-xl">
        <p className="border-b border-border bg-surface-subtle px-4 py-2.5 text-xs font-semibold text-text-label">
          Affected Tickets
        </p>

        <ul className="max-h-64 list-none overflow-y-auto">
          {tickets.map((ticket) => (
            <li
              key={ticket.id}
              className="shrink-0 border-b border-border-subtle px-4 py-3 last:border-b-0"
            >
              <p className="text-sm font-semibold text-text-primary">
                #{ticket.code} • {ticket.subject}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {ticket.productName}
              </p>

              <div className="mt-2.5 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <span className="w-14 shrink-0">Status:</span>
                  <TicketStatusBadge status={ticket.status} />
                  <ArrowRight size={13} aria-hidden="true" />
                  <TicketStatusBadge status={status} />
                </div>

                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <span className="w-14 shrink-0">Priority:</span>
                  <TicketPriorityBadge priority={ticket.priority} />
                  <ArrowRight size={13} aria-hidden="true" />
                  <TicketPriorityBadge priority={priority} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card
        variant="info"
        role="note"
        className="mt-4 flex items-start gap-2.5 px-3.5 py-3 text-xs text-blue-800"
      >
        <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>
          This action will update{' '}
          <span className="font-semibold">
            {count} {noun}
          </span>
          . Selected customers will receive automated notifications.
        </p>
      </Card>
    </ConfirmationModal>
  );
}
