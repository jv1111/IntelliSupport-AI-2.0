import type { BusinessProduct } from '../products/types';

export interface PlaygroundBotMessageOption {
  id: string;
  question: string;
  type: 'message' | 'followUp';
}

export interface PlaygroundFollowUpOption {
  id: string;
  prompt: string;
}

export interface PlaygroundConversationMessage {
  senderType: 'CUSTOMER' | 'BOT' | 'AGENT' | 'SYSTEM';
  content: string;
  createdAt: string;
}

export interface PlaygroundConversation {
  id: string;
  messages: PlaygroundConversationMessage[] | null;
}

export interface PlaygroundProductContext {
  product: BusinessProduct;
  botMessages: PlaygroundBotMessageOption[];
  conversation: PlaygroundConversation;
}

export interface PlaygroundMessageResponse {
  question: string;
  answer: string;
  source: 'BOT_MANAGER';
  conversationId: string;
  nextFollowUps: PlaygroundFollowUpOption[];
}

export interface SendPlaygroundCustomerMessageInput {
  productId: string;
  conversationId: string;
  content: string;
}

export interface SendPlaygroundGeminiMessageInput {
  productId: string;
  conversationId: string;
  content: string;
}

export type SendPlaygroundMessageInput =
  | {
      productId: string;
      source: 'BOT_MANAGER';
      conversationId?: string;
      messageId: string;
      followUpId?: never;
    }
  | {
      productId: string;
      source: 'BOT_MANAGER';
      conversationId?: string;
      followUpId: string;
      messageId?: never;
    };
