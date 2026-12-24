'use client';

import { useCallback, useEffect, useRef } from 'react';

import { connectConversationSocket } from '@/services/conversations/conversation-socket';
import type { ConversationSocketEvent } from '@/services/conversations/conversation-socket';

interface ConversationSocketCallbacks {
  onMessage: (event: ConversationSocketEvent) => void;
  onConnect: () => void;
}

export function useBusinessConversationSocket(
  onMessage: ConversationSocketCallbacks['onMessage'],
  onConnect: ConversationSocketCallbacks['onConnect'],
) {
  const socketRef = useRef<ReturnType<typeof connectConversationSocket> | null>(
    null,
  );

  const callbacksRef = useRef<ConversationSocketCallbacks>({
    onMessage,
    onConnect,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessage,
      onConnect,
    };
  }, [onMessage, onConnect]);

  useEffect(() => {
    const socket = connectConversationSocket('business');

    socketRef.current = socket;

    const handleMessage = (event: ConversationSocketEvent) => {
      callbacksRef.current.onMessage(event);
    };

    const handleConnect = () => {
      callbacksRef.current.onConnect();
    };

    socket.on('conversation:message', handleMessage);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('conversation:message', handleMessage);
      socket.off('connect', handleConnect);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return useCallback(() => {
    socketRef.current?.connect();
  }, []);
}
