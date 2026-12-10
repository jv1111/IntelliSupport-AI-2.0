import { Plus } from 'lucide-react';

import { Button } from '@intellisupport/ui';

import { InstantChatReplyFollowUpCard } from '@/components/bot-manager/instant-chat-reply-follow-up-card';
import type { InstantChatReplyFollowUp } from '@/sample/bot-manager';

interface InstantChatReplyFollowUpListProps {
  followUps: readonly InstantChatReplyFollowUp[];
  maxFollowUps: number;
  maxNestedFollowUps: number;
  onAdd: () => void;
  onChange: (followUp: InstantChatReplyFollowUp) => void;
  onRemove: (followUpId: string) => void;
  onAddNestedFollowUps: (followUpId: string) => void;
}

export function InstantChatReplyFollowUpList({
  followUps,
  maxFollowUps,
  maxNestedFollowUps,
  onAdd,
  onChange,
  onRemove,
  onAddNestedFollowUps,
}: InstantChatReplyFollowUpListProps) {
  const isLimitReached = followUps.length >= maxFollowUps;

  return (
    <div className="space-y-4">
      {followUps.map((followUp, index) => (
        <InstantChatReplyFollowUpCard
          key={followUp.id}
          number={index + 1}
          followUp={followUp}
          maxNestedFollowUps={maxNestedFollowUps}
          onChange={onChange}
          onRemove={onRemove}
          onAddNestedFollowUps={onAddNestedFollowUps}
        />
      ))}

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus size={14} />}
          disabled={isLimitReached}
          onClick={onAdd}
        >
          Add Follow-up Prompt
        </Button>

        <span className="text-xs text-text-muted">
          {followUps.length} of {maxFollowUps} follow-ups
        </span>
      </div>
    </div>
  );
}
