export interface ConversationMessageRecord {
  id: string;
  conversationId: string;
  senderType: 'CUSTOMER' | 'AGENT' | 'BOT' | 'SYSTEM';
  isAutoReply: boolean;
  messageType: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM_EVENT';
  content: string;
  createdAt: string;
}

export interface ConversationRecord {
  id: string;
  productId: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  subject: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerExternalId: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  messages: ConversationMessageRecord[];
}

export interface ClientInquiryBotQuestion {
  id: string;
  label: string;
  type: 'message' | 'followUp';
}

export interface ClientInquiryBotReply {
  conversation: ConversationRecord;
  nextFollowUps: ClientInquiryBotQuestion[];
}
