import type { ChatMessage, ConversationKind } from '@intellisupport/ui';

export type ConversationTicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface BusinessConversation {
  id: string;
  kind: ConversationKind;
  title: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: ConversationTicketStatus;
  online?: boolean;
  messages: ChatMessage[];
}

export const businessConversations: BusinessConversation[] = [];
