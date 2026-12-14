import { Button } from '@intellisupport/ui';

import { InstantChatReplyMessageCard } from '@/components/bot-manager/instant-chat-reply-message-card';
import type { InstantChatReplyMessage } from '@/sample/bot-manager';

interface InstantChatReplyMessageListProps {
  messages: readonly InstantChatReplyMessage[];
  productId: string;
  maxMessages: number;
  onAdd: () => void;
  onChange: (message: InstantChatReplyMessage) => void;
  onRemove: (messageId: string) => void;
  onEditFollowUps: (
    messageId: string,
    values: {
      productId: string;
      messages: InstantChatReplyMessage[];
    },
  ) => void;
}

export function InstantChatReplyMessageList({
  messages,
  productId,
  maxMessages,
  onAdd,
  onChange,
  onRemove,
  onEditFollowUps,
}: InstantChatReplyMessageListProps) {
  const isLimitReached = messages.length >= maxMessages;
  const formValues = {
    productId,
    messages: [...messages],
  };

  return (
    <div className="space-y-4">
      {messages.map((message, index) => (
        <InstantChatReplyMessageCard
          key={message.id}
          number={index + 1}
          message={message}
          removable={messages.length > 1}
          onChange={onChange}
          onRemove={onRemove}
          onEditFollowUps={onEditFollowUps}
          formValues={formValues}
        />
      ))}

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLimitReached}
          onClick={onAdd}
        >
          Add Message
        </Button>

        <span className="text-xs text-text-muted">
          {messages.length} of {maxMessages} messages max
        </span>
      </div>
    </div>
  );
}
