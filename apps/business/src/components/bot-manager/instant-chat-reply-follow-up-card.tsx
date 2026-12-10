import { Plus, Trash2 } from 'lucide-react';

import { Button, Card, Input } from '@intellisupport/ui';

import { RequiredFieldLabel } from '@/components/shared/form-primitives';
import type { InstantChatReplyFollowUp } from '@/sample/bot-manager';

interface InstantChatReplyFollowUpCardProps {
  number: number;
  followUp: InstantChatReplyFollowUp;
  maxNestedFollowUps: number;
  onChange: (followUp: InstantChatReplyFollowUp) => void;
  onRemove: (followUpId: string) => void;
  onAddNestedFollowUps: (followUpId: string) => void;
}

export function InstantChatReplyFollowUpCard({
  number,
  followUp,
  maxNestedFollowUps,
  onChange,
  onRemove,
  onAddNestedFollowUps,
}: InstantChatReplyFollowUpCardProps) {
  const isDraft = !followUp.prompt.trim() || !followUp.answer.trim();
  const nestedCount = followUp.nestedFollowUps.length;
  const isNestedLimitReached = nestedCount >= maxNestedFollowUps;

  return (
    <Card variant="subtle" className="p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-medium text-text-muted">
          Follow-up {number}
          {isDraft ? ' (Draft)' : ''}
        </h3>

        <Button
          type="button"
          variant="danger-text"
          size="icon"
          aria-label={`Remove follow-up ${number}`}
          onClick={() => onRemove(followUp.id)}
        >
          <Trash2 size={14} aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label={`Follow-up Prompt / Customer Option ${number}`}
          labelAction={<RequiredFieldLabel />}
          placeholder="e.g., I received the wrong item"
          size="sm"
          value={followUp.prompt}
          onChange={(event) =>
            onChange({ ...followUp, prompt: event.target.value })
          }
          required
        />

        <Input
          label={`Automatic Answer ${number}`}
          labelAction={<RequiredFieldLabel />}
          placeholder="e.g., Please provide a photo of the received item and your order number."
          size="sm"
          value={followUp.answer}
          onChange={(event) =>
            onChange({ ...followUp, answer: event.target.value })
          }
          required
        />
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        leftIcon={<Plus size={14} />}
        disabled={isDraft || isNestedLimitReached}
        onClick={() => onAddNestedFollowUps(followUp.id)}
      >
        Add Level 2 Follow-ups ({nestedCount}/{maxNestedFollowUps})
      </Button>
    </Card>
  );
}
