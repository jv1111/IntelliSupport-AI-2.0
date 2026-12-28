import { Badge, type BadgeVariant } from '@intellisupport/ui';

import {
  getSupportTicketPriorityLabel,
  getSupportTicketStatusLabel,
} from '@/services/support-tickets/constants';
import type {
  SupportTicketPriority,
  SupportTicketStatus,
} from '@/services/support-tickets/types';

const STATUS_VARIANTS: Record<SupportTicketStatus, BadgeVariant> = {
  open: 'warning',
  'in-progress': 'info',
  resolved: 'success',
  closed: 'muted',
};

const PRIORITY_VARIANTS: Record<SupportTicketPriority, BadgeVariant> = {
  high: 'danger',
  medium: 'warning',
  low: 'muted',
};

export function TicketStatusBadge({ status }: { status: SupportTicketStatus }) {
  return (
    <Badge size="small" variant={STATUS_VARIANTS[status]}>
      {getSupportTicketStatusLabel(status)}
    </Badge>
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: SupportTicketPriority;
}) {
  return (
    <Badge size="small" variant={PRIORITY_VARIANTS[priority]}>
      {getSupportTicketPriorityLabel(priority)}
    </Badge>
  );
}
