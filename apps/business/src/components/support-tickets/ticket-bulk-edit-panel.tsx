'use client';

import { useState } from 'react';
import { CircleCheck, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  Select,
} from '@intellisupport/ui';

import { TicketUpdateConfirmModal } from '@/components/support-tickets/ticket-update-confirm-modal';
import {
  supportTicketPriorityOptions,
  supportTicketStatusOptions,
} from '@/services/support-tickets/constants';
import type {
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@/services/support-tickets/types';

export interface TicketBulkEditValues {
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
}

interface TicketBulkEditPanelProps {
  selectedTickets: readonly SupportTicket[];
  onUpdate: (values: TicketBulkEditValues) => Promise<string | null>;
  onDelete: () => Promise<string | null>;
}

export function TicketBulkEditPanel({
  selectedTickets,
  onUpdate,
  onDelete,
}: TicketBulkEditPanelProps) {
  const firstSelectedTicket = selectedTickets[0];

  const [status, setStatus] = useState<SupportTicketStatus>(
    firstSelectedTicket?.status ?? 'open',
  );
  const [priority, setPriority] = useState<SupportTicketPriority>(
    firstSelectedTicket?.priority ?? 'medium',
  );
  const [updateOpen, setUpdateOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const count = selectedTickets.length;
  const noun = count === 1 ? 'ticket' : 'tickets';

  const handleUpdateConfirm = async () => {
    if (isUpdating) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const error = await onUpdate({ status, priority });

      if (error) {
        setUpdateError(error);
        return;
      }

      setUpdateOpen(false);
    } catch (error) {
      console.error('Unable to update selected support tickets.', error);
      setUpdateError(
        'Unable to update the selected tickets. Please try again.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const error = await onDelete();

      if (error) {
        setDeleteError(error);
        return;
      }

      setDeleteOpen(false);
    } catch (error) {
      console.error('Unable to delete selected support tickets.', error);
      setDeleteError(
        'Unable to delete the selected tickets. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (count === 0) {
    return (
      <Card
        variant="panel"
        role="region"
        aria-label="Bulk edit tickets"
        className="p-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">
          Selected Tickets (0)
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Select one or more tickets to update their status and priority.
        </p>
      </Card>
    );
  }

  return (
    <Card
      variant="panel"
      role="region"
      aria-label="Bulk edit tickets"
      className="overflow-hidden"
    >
      <div className="p-4">
        <h2 className="text-sm font-semibold text-text-primary">
          Selected Tickets ({count})
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          Bulk Edit: {count} {count === 1 ? 'Ticket' : 'Tickets'} Selected
        </p>

        <ul className="mt-3 flex max-h-40 list-none flex-col gap-1.5 overflow-y-auto">
          {selectedTickets.map((ticket) => (
            <li
              key={ticket.id}
              className="shrink-0 truncate rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-text-primary"
            >
              #{ticket.code} {ticket.subject}
            </li>
          ))}
        </ul>

        <p className="mt-2 text-2xs text-text-muted">
          Apply changes to all selected tickets at once.
        </p>
      </div>

      <div className="border-t border-border-subtle p-4">
        <h3 className="text-sm font-semibold text-text-primary">
          Update Status &amp; Priority
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-text-label">Status</p>
            <Select
              ariaLabel="Status"
              options={supportTicketStatusOptions}
              value={status}
              onValueChange={setStatus}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-text-label">
              Priority
            </p>
            <Select
              ariaLabel="Priority"
              options={supportTicketPriorityOptions}
              value={priority}
              onValueChange={setPriority}
            />
          </div>
        </div>

        <Button
          fullWidth
          className="mt-4"
          leftIcon={<CircleCheck size={16} />}
          onClick={() => {
            setUpdateError(null);
            setUpdateOpen(true);
          }}
        >
          Update Selected {count === 1 ? 'Ticket' : 'Tickets'}
        </Button>

        <p className="mt-2 text-2xs text-text-muted">
          Changes will apply to all {count} selected {noun}.
        </p>

        <div className="mt-4 flex justify-end border-t border-border-subtle pt-4">
          <Button
            variant="danger-soft"
            size="sm"
            leftIcon={<Trash2 size={14} />}
            onClick={() => {
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          >
            Delete Selected
          </Button>
        </div>
      </div>

      <TicketUpdateConfirmModal
        open={updateOpen}
        tickets={selectedTickets}
        status={status}
        priority={priority}
        isLoading={isUpdating}
        errorMessage={updateError}
        onConfirm={() => void handleUpdateConfirm()}
        onClose={() => {
          setUpdateOpen(false);
          setUpdateError(null);
        }}
      />

      <DeleteConfirmationModal
        open={deleteOpen}
        itemName={`${count} ${noun}`}
        itemType="support tickets"
        warningMessage="This will permanently delete the selected support tickets."
        confirmLabel="Delete tickets"
        isLoading={isDeleting}
        errorMessage={deleteError ?? undefined}
        onConfirm={() => void handleDeleteConfirm()}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteError(null);
        }}
      />
    </Card>
  );
}
