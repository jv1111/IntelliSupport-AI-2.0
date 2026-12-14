import { Trash2 } from 'lucide-react';

import { Button, Card, Input } from '@intellisupport/ui';

import { RequiredFieldLabel } from '@/components/shared/form-primitives';
import type { InstantChatReplyMessage } from '@/sample/bot-manager';

interface InstantChatReplyMessageCardProps {
  number: number;
  message: InstantChatReplyMessage;
  removable: boolean;
  onChange: (message: InstantChatReplyMessage) => void;
  onRemove: (messageId: string) => void;
  onEditFollowUps: (
    messageId: string,
    values: {
      productId: string;
      messages: InstantChatReplyMessage[];
    },
  ) => void;
  formValues: {
    productId: string;
    messages: InstantChatReplyMessage[];
  };
}

export function InstantChatReplyMessageCard({
  number,
  message,
  removable,
  onChange,
  onRemove,
  onEditFollowUps,
  formValues,
}: InstantChatReplyMessageCardProps) {
  return (
    <Card variant="subtle" className="p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold text-text-muted">
          Message {number}
        </h3>

        {removable && (
          <Button
            type="button"
            variant="danger-text"
            size="icon"
            aria-label={`Remove message ${number}`}
            onClick={() => onRemove(message.id)}
          >
            <Trash2 size={14} aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label={`Message / Customer Question ${number}`}
          labelAction={<RequiredFieldLabel />}
          placeholder="e.g., Where is my order?"
          size="sm"
          value={message.question}
          onChange={(event) =>
            onChange({ ...message, question: event.target.value })
          }
          required
        />

        <Input
          label={`Automatic Answer ${number}`}
          labelAction={<RequiredFieldLabel />}
          placeholder="e.g., Use your tracking number to check the order status."
          size="sm"
          value={message.answer}
          onChange={(event) =>
            onChange({ ...message, answer: event.target.value })
          }
          required
        />
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        disabled={!message.question.trim() || !message.answer.trim()}
        onClick={() => onEditFollowUps(message.id, formValues)}
      >
        Add Follow-up ({message.followUps?.length ?? 0}/3)
      </Button>
    </Card>
  );
}
