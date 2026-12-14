'use client';

import { useRef, useState, type SubmitEventHandler } from 'react';

import { SmallBadge } from '@intellisupport/ui';

import { InstantChatReplyFollowUpList } from '@/components/bot-manager/instant-chat-reply-follow-up-list';
import { FormActions } from '@/components/shared/form-primitives';
import type { InstantChatReplyFollowUp } from '@/sample/bot-manager';

export const MAX_FOLLOW_UPS = 3;
const MAX_NESTED_FOLLOW_UPS = 3;

export interface InstantChatReplyFollowUpFormValues {
  followUps: InstantChatReplyFollowUp[];
}

export interface InstantChatReplyFollowUpFormProps {
  productName: string;
  initialFollowUps: readonly InstantChatReplyFollowUp[];
  onCancel: () => void;
  onSubmit: (values: InstantChatReplyFollowUpFormValues) => void;
}

const createEmptyFollowUp = (id: string): InstantChatReplyFollowUp => ({
  id,
  prompt: '',
  answer: '',
  nestedFollowUps: [],
});

export function InstantChatReplyFollowUpForm({
  productName,
  initialFollowUps,
  onCancel,
  onSubmit,
}: InstantChatReplyFollowUpFormProps) {
  const [followUps, setFollowUps] = useState<InstantChatReplyFollowUp[]>([
    ...initialFollowUps,
  ]);

  const nextFollowUpNumber = useRef(initialFollowUps.length + 1);
  const nextNestedFollowUpNumber = useRef(1);

  const handleFollowUpAdd = () => {
    if (followUps.length >= MAX_FOLLOW_UPS) return;

    const id = `follow-up-${nextFollowUpNumber.current}`;
    nextFollowUpNumber.current += 1;

    setFollowUps((current) => [...current, createEmptyFollowUp(id)]);
  };

  const handleFollowUpChange = (updated: InstantChatReplyFollowUp) => {
    setFollowUps((current) =>
      current.map((followUp) =>
        followUp.id === updated.id ? updated : followUp,
      ),
    );
  };

  const handleFollowUpRemove = (followUpId: string) => {
    setFollowUps((current) =>
      current.filter((followUp) => followUp.id !== followUpId),
    );
  };

  const handleAddNestedFollowUps = (followUpId: string) => {
    setFollowUps((current) =>
      current.map((followUp) => {
        if (followUp.id !== followUpId) return followUp;
        if (followUp.nestedFollowUps.length >= MAX_NESTED_FOLLOW_UPS) {
          return followUp;
        }

        const id = `nested-follow-up-${nextNestedFollowUpNumber.current}`;
        nextNestedFollowUpNumber.current += 1;

        return {
          ...followUp,
          nestedFollowUps: [
            ...followUp.nestedFollowUps,
            createEmptyFollowUp(id),
          ],
        };
      }),
    );
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    onSubmit({ followUps });
  };

  return (
    <form onSubmit={handleSubmit}>
      <section aria-labelledby="follow-up-level-1-heading">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2
            id="follow-up-level-1-heading"
            className="text-base font-semibold text-text-primary"
          >
            Follow-up Level 1
          </h2>

          <SmallBadge variant="muted">
            {followUps.length} of {MAX_FOLLOW_UPS} follow-ups created (Max{' '}
            {MAX_FOLLOW_UPS})
          </SmallBadge>
        </div>

        <InstantChatReplyFollowUpList
          followUps={followUps}
          maxFollowUps={MAX_FOLLOW_UPS}
          maxNestedFollowUps={MAX_NESTED_FOLLOW_UPS}
          onAdd={handleFollowUpAdd}
          onChange={handleFollowUpChange}
          onRemove={handleFollowUpRemove}
          onAddNestedFollowUps={handleAddNestedFollowUps}
        />
      </section>

      <p className="mt-6 text-xs text-text-muted">
        Changes will apply to the {productName} bot flow.
      </p>

      <FormActions onCancel={onCancel} submitLabel="Save Follow-ups" />
    </form>
  );
}
