import { io } from 'socket.io-client';
import type { GeneralChatMessage } from './types';

export interface GeneralChatSocketEvent {
  conversationId: string;
  customerName: string | null;
  message: Pick<
    GeneralChatMessage,
    'id' | 'senderType' | 'messageType' | 'content' | 'createdAt'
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
