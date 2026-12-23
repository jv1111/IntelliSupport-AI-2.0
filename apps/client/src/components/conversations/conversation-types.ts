export type ConversationKind = 'direct-message' | 'ticket';
export type ConversationFilter = 'all' | ConversationKind;
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface ConversationMessage {
  id: string;
  author: 'contact' | 'customer';
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  kind: ConversationKind;
  badgeLabel?: string;
  title: string;
  organization?: string;
  relatedItem?: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: TicketStatus;
  online?: boolean;
  messages: ConversationMessage[];
}
