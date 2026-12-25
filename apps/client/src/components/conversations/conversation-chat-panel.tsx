'use client';

import { Building2, Hash } from 'lucide-react';
import { ChatBox } from '@intellisupport/ui';
import type { Conversation, TicketStatus } from './conversation-types';

interface ConversationChatPanelProps {
  conversation: Conversation;
  selectedStoreName: string;
  onSendMessage: (text: string) => void;
  quickQuestions: { id: string; label: string }[];
  onQuickQuestionSelect: (id: string) => void;
  onRestartQuickQuestions?: () => void;
  isRestartingQuickQuestions?: boolean;
}

function statusVariant(status: TicketStatus) {
  if (status === 'Open') return 'warning';
  if (status === 'In Progress') return 'info';
  return 'success';
}

export function ConversationChatPanel({
  conversation,
  selectedStoreName,
  onSendMessage,
  quickQuestions,
  onQuickQuestionSelect,
  onRestartQuickQuestions,
  isRestartingQuickQuestions,
}: ConversationChatPanelProps) {
  const isTicket = conversation.kind === 'ticket';
  const isInquiry = conversation.kind === 'inquiry';

  return (
    <ChatBox
      key={conversation.id}
      ariaLabel={`Conversation with ${
        isTicket ? conversation.title : selectedStoreName
      }`}
      title={isTicket ? conversation.title : selectedStoreName}
      subtitle={
        isTicket
          ? conversation.relatedItem
          : isInquiry
            ? conversation.title
            : conversation.subtitle
      }
      badgeLabel={
        isTicket
          ? `Ticket ${conversation.ticketId ?? ''}`
          : isInquiry
            ? 'Inquiry'
            : (conversation.badgeLabel ?? 'Direct Message')
      }
      icon={
        isTicket ? (
          <Hash size={20} aria-hidden="true" />
        ) : (
          <Building2 size={19} aria-hidden="true" />
        )
      }
      online={conversation.kind === 'direct-message' && conversation.online}
      status={
        conversation.ticketStatus
          ? {
              label: conversation.ticketStatus,
              variant: statusVariant(conversation.ticketStatus),
            }
          : undefined
      }
      notice={
        isTicket
          ? `Ticket ${conversation.ticketId} · ${conversation.ticketStatus ?? 'Open'} · Conversation history`
          : isInquiry
            ? `You are inquiring about ${conversation.title}.`
            : 'This is a direct message thread with your account manager.'
      }
      messages={conversation.messages}
      quickQuestions={quickQuestions}
      onQuickQuestionSelect={onQuickQuestionSelect}
      onRestartQuickQuestions={onRestartQuickQuestions}
      isRestartingQuickQuestions={isRestartingQuickQuestions}
      placeholder="Type your message to the specialist..."
      className="min-h-128"
      onSendMessage={onSendMessage}
    />
  );
}
