import {
  ConversationListItem,
  type ConversationListItemProps,
} from './conversation-list-item';

export interface ConversationListEntry extends Omit<
  ConversationListItemProps,
  'selected' | 'onSelect'
> {
  id: string;
}

export interface ConversationListProps {
  conversations: readonly ConversationListEntry[];
  selectedId?: string;
  emptyMessage?: string;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({
  conversations,
  selectedId,
  emptyMessage = 'No conversations match your search.',
  onSelectConversation,
}: ConversationListProps) {
  if (conversations.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-sm text-text-muted">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="m-0 list-none p-0">
      {conversations.map(({ id, ...conversation }) => (
        <li key={id}>
          <ConversationListItem
            {...conversation}
            selected={id === selectedId}
            onSelect={() => onSelectConversation(id)}
          />
        </li>
      ))}
    </ul>
  );
}
