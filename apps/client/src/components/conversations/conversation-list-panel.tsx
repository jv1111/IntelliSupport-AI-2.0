'use client';

import {
  ConversationList,
  ConversationListToolbar,
  type ConversationListEntry,
} from '@intellisupport/ui';
import type { ConversationFilter } from './conversation-types';

interface ConversationFilterOption {
  value: ConversationFilter;
  label: string;
  count?: number;
}

interface ConversationListPanelProps {
  conversations: ConversationListEntry[];
  selectedId?: string;
  search: string;
  filter: ConversationFilter;
  filterOptions: ConversationFilterOption[];
  onSearchChange: (value: string) => void;
  onFilterChange: (value: ConversationFilter) => void;
  onSelectConversation: (id: string) => void;
}

export function ConversationListPanel({
  conversations,
  selectedId,
  search,
  filter,
  filterOptions,
  onSearchChange,
  onFilterChange,
  onSelectConversation,
}: ConversationListPanelProps) {
  return (
    <aside
      aria-label="Conversation list"
      className="flex min-w-0 flex-col border-b border-border-subtle md:border-r md:border-b-0"
    >
      <ConversationListToolbar<ConversationFilter>
        search={search}
        filter={filter}
        filterOptions={filterOptions}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
      />

      <div className="max-h-72 overflow-y-auto md:max-h-none md:flex-1">
        <ConversationList
          conversations={conversations}
          selectedId={selectedId}
          onSelectConversation={onSelectConversation}
        />
      </div>
    </aside>
  );
}
