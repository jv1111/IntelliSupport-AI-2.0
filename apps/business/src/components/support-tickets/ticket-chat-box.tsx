'use client';

import { X } from 'lucide-react';

import { Button, Card, ChatBox, type ChatMessage } from '@intellisupport/ui';

import type { SupportTicket } from '@/services/support-tickets/types';

interface TicketChatBoxProps {
  ticket: SupportTicket;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onClose: () => void;
}

export function TicketChatBox({
  ticket,
  messages,
  onSendMessage,
  onClose,
}: TicketChatBoxProps) {
  return (
    <Card
      variant="panel"
      className="fixed right-6 bottom-6 z-40 flex h-112 w-80 max-w-[calc(100vw-3rem)] flex-col overflow-hidden shadow-xl"
    >
      <ChatBox
        ariaLabel={`Conversation about ${ticket.code}`}
        title={`#${ticket.code}`}
        subtitle={ticket.subject}
        messages={messages}
        placeholder="Type your reply..."
        className="min-h-0 flex-1"
        headerAction={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close chat"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </Button>
        }
        onSendMessage={onSendMessage}
      />
    </Card>
  );
}
