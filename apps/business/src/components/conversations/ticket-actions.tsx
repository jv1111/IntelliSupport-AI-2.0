'use client';

import { useState } from 'react';

import { Button, Select } from '@intellisupport/ui';

import {
  TicketStatusConfirmModal,
  type TicketStatusAction,
} from '@/components/conversations/ticket-status-confirm-modal';
import {
  supportTicketPriorityOptions,
  supportTicketPriorityToApi,
} from '@/services/support-tickets/constants';
import type {
  SupportTicketApiPriority,
  SupportTicketApiStatus,
} from '@/services/support-tickets/types';

const PRIORITY_OPTIONS = supportTicketPriorityOptions.map((option) => ({
  value: supportTicketPriorityToApi(option.value),
  label: option.label,
}));

interface TicketActionsProps {
  status: SupportTicketApiStatus;
  priority: SupportTicketApiPriority;
  onPriorityChange: (
    priority: SupportTicketApiPriority,
  ) => Promise<string | null>;
  onStatusChange: (status: SupportTicketApiStatus) => Promise<string | null>;
}

export function TicketActions({
  status,
  priority,
  onPriorityChange,
  onStatusChange,
}: TicketActionsProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusAction, setStatusAction] = useState<TicketStatusAction | null>(
    null,
  );

  const runUpdate = async (update: () => Promise<string | null>) => {
    if (isPending) return false;

    setIsPending(true);
    setError(null);

    try {
      const message = await update();
      setError(message);
      return !message;
    } catch (error) {
      console.error('Unable to update the support ticket.', error);
      setError('Unable to update the support ticket. Please try again.');
      return false;
    } finally {
      setIsPending(false);
    }
  };

  const openConfirmation = (action: TicketStatusAction) => {
    setError(null);
    setStatusAction(action);
  };

  const closeConfirmation = () => {
    setError(null);
    setStatusAction(null);
  };

  const handleConfirm = async () => {
    if (!statusAction) return;

    const succeeded = await runUpdate(() => onStatusChange(statusAction));

    if (succeeded) setStatusAction(null);
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {error && !statusAction && (
        <p role="alert" className="text-xs text-feedback-danger-strong">
          {error}
        </p>
      )}

      {status === 'CLOSED' ? (
        <Button
          size="sm"
          className="h-10"
          disabled={isPending}
          onClick={() => openConfirmation('OPEN')}
        >
          Open
        </Button>
      ) : (
        <>
          <Select<SupportTicketApiPriority>
            ariaLabel="Ticket priority"
            prefix="Priority"
            className="w-44"
            options={PRIORITY_OPTIONS}
            value={priority}
            onValueChange={(value) =>
              void runUpdate(() => onPriorityChange(value))
            }
          />
          <Button
            size="sm"
            className="h-10"
            disabled={isPending || status === 'RESOLVED'}
            onClick={() => openConfirmation('RESOLVED')}
          >
            Resolve
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            disabled={isPending}
            onClick={() => openConfirmation('CLOSED')}
          >
            Close
          </Button>
        </>
      )}

      <TicketStatusConfirmModal
        action={statusAction}
        errorMessage={error}
        isLoading={isPending}
        onConfirm={() => void handleConfirm()}
        onClose={closeConfirmation}
      />
    </div>
  );
}
