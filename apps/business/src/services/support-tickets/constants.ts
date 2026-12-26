import type {
  SupportTicketApiPriority,
  SupportTicketApiStatus,
  SupportTicketPriority,
  SupportTicketStatus,
  SupportTicketStatusLabel,
} from './types';

const STATUS_LABELS: Record<SupportTicketStatus, SupportTicketStatusLabel> = {
  open: 'Open',
  'in-progress': 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const PRIORITY_LABELS: Record<SupportTicketPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const STATUS_FROM_API: Record<SupportTicketApiStatus, SupportTicketStatus> = {
  OPEN: 'open',
  IN_PROGRESS: 'in-progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

const STATUS_TO_API: Record<SupportTicketStatus, SupportTicketApiStatus> = {
  open: 'OPEN',
  'in-progress': 'IN_PROGRESS',
  resolved: 'RESOLVED',
  closed: 'CLOSED',
};

const PRIORITY_FROM_API: Record<
  SupportTicketApiPriority,
  SupportTicketPriority
> = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

const PRIORITY_TO_API: Record<SupportTicketPriority, SupportTicketApiPriority> =
  {
    high: 'HIGH',
    medium: 'MEDIUM',
    low: 'LOW',
  };

export const supportTicketStatusOptions = (
  Object.keys(STATUS_LABELS) as SupportTicketStatus[]
).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

export const supportTicketPriorityOptions = (
  Object.keys(PRIORITY_LABELS) as SupportTicketPriority[]
).map((value) => ({
  value,
  label: PRIORITY_LABELS[value],
}));

export const supportTicketStatusFromApi = (
  status: SupportTicketApiStatus,
): SupportTicketStatus => STATUS_FROM_API[status];

export const supportTicketStatusToApi = (
  status: SupportTicketStatus,
): SupportTicketApiStatus => STATUS_TO_API[status];

export const supportTicketPriorityFromApi = (
  priority: SupportTicketApiPriority,
): SupportTicketPriority => PRIORITY_FROM_API[priority];

export const supportTicketPriorityToApi = (
  priority: SupportTicketPriority,
): SupportTicketApiPriority => PRIORITY_TO_API[priority];

export const getSupportTicketStatusLabel = (
  status: SupportTicketStatus,
): SupportTicketStatusLabel => STATUS_LABELS[status];

export const getSupportTicketPriorityLabel = (
  priority: SupportTicketPriority,
): string => PRIORITY_LABELS[priority];

export const getSupportTicketApiStatusLabel = (
  status: SupportTicketApiStatus,
): SupportTicketStatusLabel =>
  getSupportTicketStatusLabel(supportTicketStatusFromApi(status));
