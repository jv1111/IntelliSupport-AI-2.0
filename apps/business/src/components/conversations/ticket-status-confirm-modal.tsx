'use client';

import { ConfirmationModal } from '@intellisupport/ui';

import type { SupportTicketApiStatus } from '@/services/support-tickets/types';

export type TicketStatusAction = Extract<
  SupportTicketApiStatus,
  'OPEN' | 'RESOLVED' | 'CLOSED'
>;

const STATUS_ACTION_CONTENT = {
  OPEN: {
    title: 'Reopen ticket?',
    description: 'This ticket will be moved back to open.',
    confirmLabel: 'Open Ticket',
    loadingLabel: 'Opening...',
    variant: 'default',
  },
  RESOLVED: {
    title: 'Resolve ticket?',
    description: 'This ticket will be marked as resolved.',
    confirmLabel: 'Resolve Ticket',
    loadingLabel: 'Resolving...',
    variant: 'default',
  },
  CLOSED: {
    title: 'Close ticket?',
    description: 'This ticket will be closed. You can reopen it later.',
    confirmLabel: 'Close Ticket',
    loadingLabel: 'Closing...',
    variant: 'danger',
  },
} as const;

interface TicketStatusConfirmModalProps {
  action: TicketStatusAction | null;
  errorMessage: string | null;
  isLoading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function TicketStatusConfirmModal({
  action,
  errorMessage,
  isLoading,
  onConfirm,
  onClose,
}: TicketStatusConfirmModalProps) {
  if (!action) return null;

  const content = STATUS_ACTION_CONTENT[action];

  return (
    <ConfirmationModal
      open
      title={content.title}
      description={content.description}
      errorMessage={errorMessage}
      confirmLabel={isLoading ? content.loadingLabel : content.confirmLabel}
      variant={content.variant}
      isLoading={isLoading}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
