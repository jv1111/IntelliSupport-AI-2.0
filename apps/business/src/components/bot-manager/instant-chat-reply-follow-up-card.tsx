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
  const nestedFollowUps = followUp.nestedFollowUps;
  const isDraft = !followUp.prompt.trim() || !followUp.answer.trim();

  const updateNested = (
    nestedId: string,
    changes: Partial<InstantChatReplyFollowUp>,
  ) => {
    onChange({
      ...followUp,
      nestedFollowUps: nestedFollowUps.map((nested) =>
        nested.id === nestedId ? { ...nested, ...changes } : nested,
      ),
    });
  };

  const removeNested = (nestedId: string) => {
    onChange({
      ...followUp,
      nestedFollowUps: nestedFollowUps.filter(
        (nested) => nested.id !== nestedId,
      ),
    });
  };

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
          placeholder="e.g., Please provide your order number."
          size="sm"
          value={followUp.answer}
          onChange={(event) =>
            onChange({ ...followUp, answer: event.target.value })
          }
          required
        />
      </div>

      {nestedFollowUps.map((nested, index) => (
        <div
          key={nested.id}
          className="mt-4 rounded-lg border border-border-subtle bg-surface p-3"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium text-text-muted">
              Level 2 Follow-up {index + 1}
            </p>

            <Button
              type="button"
              variant="danger-text"
              size="icon"
              aria-label={`Remove nested follow-up ${index + 1}`}
              onClick={() => removeNested(nested.id)}
            >
              <Trash2 size={14} aria-hidden="true" />
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Nested Customer Option"
              labelAction={<RequiredFieldLabel />}
              placeholder="e.g., I have my order number"
              size="sm"
              value={nested.prompt}
              onChange={(event) =>
                updateNested(nested.id, { prompt: event.target.value })
              }
              required
            />

            <Input
              label="Automatic Answer"
              labelAction={<RequiredFieldLabel />}
              placeholder="Enter the automatic answer"
              size="sm"
              value={nested.answer}
              onChange={(event) =>
                updateNested(nested.id, { answer: event.target.value })
              }
              required
            />
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        leftIcon={<Plus size={14} />}
        disabled={isDraft || nestedFollowUps.length >= maxNestedFollowUps}
        onClick={() => onAddNestedFollowUps(followUp.id)}
      >
        Add Level 2 Follow-ups ({nestedFollowUps.length}/{maxNestedFollowUps})
      </Button>
    </Card>
  );
}
