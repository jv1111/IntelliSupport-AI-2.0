import type { ChatMessage, ConversationKind } from '@intellisupport/ui';
import type {
  ClientInquiryBotQuestion,
  ClientInquiryBotReply,
  ConversationRecord,
} from '@/services/conversations/types';

export type { ConversationKind } from '@intellisupport/ui';
export type ConversationFilter = 'all' | ConversationKind;
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface ClientInquiryContext {
  productId: string;
  productName: string;
}

export interface ClientConversationActions {
  getOrCreateConversation: (storeSlug: string) => Promise<ConversationRecord>;
  sendConversationMessage: (
    conversationId: string,
    content: string,
  ) => Promise<ConversationRecord>;
  getClientConversations: (storeSlug: string) => Promise<ConversationRecord[]>;
  sendInquiryMessage: (
    productId: string,
    content: string,
    conversationId?: string,
  ) => Promise<ConversationRecord>;
  getClientInquiryInstantChatReplyEnabled: (
    productId: string,
  ) => Promise<boolean>;
  getClientInquiryBotQuestions: (
    productId: string,
    conversationId?: string,
  ) => Promise<ClientInquiryBotQuestion[]>;
  sendClientInquiryBotReply: (
    productId: string,
    questionId: string,
    questionType: ClientInquiryBotQuestion['type'],
    conversationId?: string,
  ) => Promise<ClientInquiryBotReply>;
  restartClientInquiryBot: (
    productId: string,
    conversationId: string,
  ) => Promise<ClientInquiryBotQuestion[]>;
  sendClientInquiryGeminiReply: (
    conversationId: string,
    content: string,
  ) => Promise<ConversationRecord>;
}

export interface ConversationMessage extends ChatMessage {
  id: string;
}

export interface Conversation {
  id: string;
  kind: ConversationKind;
  productId?: string;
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
