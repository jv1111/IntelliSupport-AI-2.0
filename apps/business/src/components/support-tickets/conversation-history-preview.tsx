'use client';

import { Building2, Lock } from 'lucide-react';

import { ChatBox } from '@intellisupport/ui';

import type { BusinessConversation } from '@/hooks/use-business-conversations';

interface ConversationHistoryPreviewProps {
  conversation?: BusinessConversation;
}

export function ConversationHistoryPreview({
  conversation,
}: ConversationHistoryPreviewProps) {
  if (!conversation) {
    return (
      <section className="flex min-h-72 min-w-0 items-center justify-center p-6 text-center">
        <p className="text-sm text-text-muted">
          Choose a conversation to view its messages.
        </p>
      </section>
    );
  }

  return (
    <ChatBox
      key={conversation.id}
      ariaLabel={`Conversation with ${conversation.title}`}
      title={conversation.title}
      subtitle={conversation.subtitle}
      badgeLabel="General Chat"
      icon={<Building2 size={19} aria-hidden="true" />}
      online={conversation.online}
      messages={conversation.messages}
      className="min-h-72 md:min-h-0"
      footer={
        <div className="ui-divider-border-t flex items-center gap-2 px-4 py-3 text-xs text-text-label sm:px-5">
          <Lock size={14} aria-hidden="true" className="shrink-0" />
          <p>
            <span className="font-semibold text-text-primary">
              Conversation History View Only
            </span>{' '}
            · Chat input is disabled for ticket creation.
          </p>
        </div>
      }
    />
  );
}
