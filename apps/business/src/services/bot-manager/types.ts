export type BotManagerSettingKey =
  'AI_SUPPORT_ASSISTANT' | 'INSTANT_CHAT_REPLY';

export interface BusinessBotManagerSetting {
  id: string;
  key: BotManagerSettingKey;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessBotReplyProduct {
  id: string;
  name: string;
  organization: string | null;
  imageUrl: string | null;
}

export interface BusinessBotReplyFollowUp {
  id: string;
  prompt: string;
  answer: string;
  nestedFollowUps: BusinessBotReplyFollowUp[];
}

export interface BusinessBotReplyMessage {
  id: string;
  configurationId: string;
  position: number;
  question: string;
  answer: string;
  followUps: BusinessBotReplyFollowUp[];
  productName?: string | null;
  messageNumber?: number | null;
}

export interface BusinessBotReplyConfiguration {
  id: string;
  product: BusinessBotReplyProduct;
  messageCount: number;
  messages?: BusinessBotReplyMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface BusinessBotReplyFollowUpInput {
  id?: string;
  prompt: string;
  answer: string;
  nestedFollowUps?: BusinessBotReplyFollowUpInput[];
}

export interface BusinessBotReplyMessageInput {
  id?: string;
  question: string;
  answer: string;
  followUps?: BusinessBotReplyFollowUpInput[];
}

export interface BusinessBotReplyConfigurationInput {
  productId: string;
  messages: BusinessBotReplyMessageInput[];
}

export interface BusinessBotReplyConfigurationUpdateInput {
  productId?: string;
  messages: BusinessBotReplyMessageInput[];
}
