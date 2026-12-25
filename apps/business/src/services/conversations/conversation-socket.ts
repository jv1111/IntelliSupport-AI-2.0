import { io } from 'socket.io-client';
import type { ConversationMessageRecord } from './types';

export interface ConversationSocketEvent {
  conversationId: string;
  customerName: string | null;
  productId: string | null;
  subject: string | null;
  message: Pick<
    ConversationMessageRecord,
    | 'id'
    | 'senderType'
    | 'isAutoReply'
    | 'messageType'
    | 'content'
    | 'createdAt'
  >;
}

export function connectConversationSocket(role: 'client' | 'business') {
  return io(process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3002', {
    autoConnect: false,
    withCredentials: true,
    auth: { role },
    reconnection: true,
  });
}
