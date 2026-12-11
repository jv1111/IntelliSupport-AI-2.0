import { SmallBadge, type SmallBadgeVariant } from '@intellisupport/ui';

import {
  getSupportTicketPriorityLabel,
  getSupportTicketStatusLabel,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from '@/sample/support-tickets';

const STATUS_VARIANTS: Record<SupportTicketStatus, SmallBadgeVariant> = {
  open: 'warning',
  'in-progress': 'info',
  resolved: 'success',
};

const PRIORITY_VARIANTS: Record<SupportTicketPriority, SmallBadgeVariant> = {
  high: 'danger',
  medium: 'warning',
  low: 'muted',
};

export function TicketStatusBadge({ status }: { status: SupportTicketStatus }) {
  return (
    <SmallBadge variant={STATUS_VARIANTS[status]}>
      {getSupportTicketStatusLabel(status)}
    </SmallBadge>
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: SupportTicketPriority;
}) {
  return (
    <SmallBadge variant={PRIORITY_VARIANTS[priority]}>
      {getSupportTicketPriorityLabel(priority)}
    </SmallBadge>
  );
}
