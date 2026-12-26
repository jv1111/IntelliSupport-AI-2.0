export type SupportTicketStatus =
  'open' | 'in-progress' | 'resolved' | 'closed';

export type SupportTicketStatusLabel =
  'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type SupportTicketPriority = 'high' | 'medium' | 'low';

export type SupportTicketApiStatus =
  'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type SupportTicketApiPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface SupportTicket {
  id: string;
  code: string;
  subject: string;
  productName: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  updatedAt: string;
  updatedAtTimestamp?: number;
  conversationId?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
}

export interface SupportTicketRecord {
  id: string;
  code: string;
  subject: string;
  status: SupportTicketApiStatus;
  priority: SupportTicketApiPriority;
  productId: string | null;
  productName: string | null;
  customerName: string | null;
  customerEmail: string | null;
  conversationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketInput {
  subject: string;
  priority?: SupportTicketApiPriority;
  conversationId?: string | null;
}

export interface UpdateSupportTicketInput {
  subject?: string;
  status?: SupportTicketApiStatus;
  priority?: SupportTicketApiPriority;
}
