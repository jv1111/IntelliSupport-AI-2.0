'use client';

import {
  ConversationList,
  ConversationListToolbar,
  type ConversationListEntry,
} from '@intellisupport/ui';

import type { BusinessConversation } from '@/hooks/use-business-conversations';

interface ConversationPickerProps {
  conversations: readonly BusinessConversation[];
  selectedId?: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
}

function toListEntry(
  conversation: BusinessConversation,
): ConversationListEntry {
  return {
    id: conversation.id,
    kind: conversation.kind,
    title: conversation.title,
    subtitle: conversation.subtitle,
    preview: conversation.preview,
    updatedAt: conversation.updatedAt,
    online: conversation.online,
  };
}

export function ConversationPicker({
  conversations,
  selectedId,
  search,
  onSearchChange,
  onSelectConversation,
}: ConversationPickerProps) {
  return (
    <aside
      aria-label="Conversations without a ticket"
      className="flex min-h-0 min-w-0 flex-col border-b border-border-subtle md:border-r md:border-b-0"
    >
      <ConversationListToolbar
        search={search}
        onSearchChange={onSearchChange}
      />

      <div className="max-h-64 overflow-y-auto md:max-h-none md:flex-1">
        <ConversationList
          conversations={conversations.map(toListEntry)}
          selectedId={selectedId}
          emptyMessage="No conversations without a ticket match your search."
          onSelectConversation={onSelectConversation}
        />
      </div>
    </aside>
  );
}
