'use client';

import { Building2, Hash, Info } from 'lucide-react';
import { Card, ChatBox } from '@intellisupport/ui';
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
  if (status === 'Resolved') return 'success';
  return 'muted';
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
  const isClosedTicket = isTicket && conversation.ticketStatus === 'Closed';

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
      footer={
        isClosedTicket ? (
          <div className="ui-divider-border-t p-3 sm:p-4">
            <Card
              variant="subtle"
              className="flex items-center gap-2.5 px-3 py-3 text-sm text-text-secondary"
            >
              <Info size={16} aria-hidden="true" className="shrink-0" />
              <p>This ticket is closed. You can no longer send messages.</p>
            </Card>
          </div>
        ) : undefined
      }
      placeholder="Type your message to the specialist..."
      className="min-h-128"
      onSendMessage={isClosedTicket ? undefined : onSendMessage}
    />
  );
}
