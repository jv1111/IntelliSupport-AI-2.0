'use client';

import { useRef, useState, type SubmitEventHandler } from 'react';

import { Select } from '@intellisupport/ui';

import { InstantChatReplyMessageList } from '@/components/bot-manager/instant-chat-reply-message-list';
import {
  FormActions,
  RequiredFieldLabel,
} from '@/components/shared/form-primitives';
import type { InstantChatReplyMessage } from '@/sample/bot-manager';

export interface InstantChatReplyFormValues {
  productId: string;
  messages: InstantChatReplyMessage[];
}

export interface InstantChatReplyFormProps {
  productOptions: { value: string; label: string }[];
  initialValues?: InstantChatReplyFormValues;
  onCancel: () => void;
  onSubmit: (values: InstantChatReplyFormValues) => void;
  onEditFollowUps: (
    messageId: string,
    values: InstantChatReplyFormValues,
  ) => void;
}

const MAX_MESSAGES = 3;

const createEmptyMessage = (id: string): InstantChatReplyMessage => ({
  id,
  question: '',
  answer: '',
});

export function InstantChatReplyForm({
  productOptions,
  initialValues,
  onCancel,
  onSubmit,
  onEditFollowUps,
}: InstantChatReplyFormProps) {
  const [productId, setProductId] = useState<string>(
    initialValues?.productId ?? productOptions[0]?.value ?? '',
  );

  const [messages, setMessages] = useState<InstantChatReplyMessage[]>(
    initialValues?.messages ?? [createEmptyMessage('message-1')],
  );

  const nextMessageNumber = useRef(messages.length + 1);

  const handleMessageAdd = () => {
    if (messages.length >= MAX_MESSAGES) return;

    const id = `message-${nextMessageNumber.current}`;
    nextMessageNumber.current += 1;

    setMessages((current) => [...current, createEmptyMessage(id)]);
  };

  const handleMessageChange = (updated: InstantChatReplyMessage) => {
    setMessages((current) =>
      current.map((message) => (message.id === updated.id ? updated : message)),
    );
  };

  const handleMessageRemove = (messageId: string) => {
    setMessages((current) =>
      current.filter((message) => message.id !== messageId),
    );
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    onSubmit({ productId, messages });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-6">
        <section aria-labelledby="instant-chat-reply-product-heading">
          <h2
            id="instant-chat-reply-product-heading"
            className="text-sm font-semibold text-text-primary"
          >
            1. Select Product or Service
          </h2>

          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-compact font-semibold text-text-label">
                Product / Service
              </span>
              <RequiredFieldLabel />
            </div>

            <Select
              ariaLabel="Product or service"
              options={productOptions}
              value={productId}
              onValueChange={setProductId}
            />
          </div>
        </section>

        <section aria-labelledby="instant-chat-reply-messages-heading">
          <h2
            id="instant-chat-reply-messages-heading"
            className="text-sm font-semibold text-text-primary"
          >
            2. Automatic Messages & Follow-ups (Max {MAX_MESSAGES} messages, up
            to 3 follow-ups per message)
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Configure top-level customer messages and their hierarchical
            follow-up prompts.
          </p>

          <div className="mt-3">
            <InstantChatReplyMessageList
              messages={messages}
              productId={productId}
              maxMessages={MAX_MESSAGES}
              onAdd={handleMessageAdd}
              onChange={handleMessageChange}
              onRemove={handleMessageRemove}
              onEditFollowUps={onEditFollowUps}
            />
          </div>
        </section>

        <p className="text-xs text-text-muted">
          Status: Draft (Automatic replies will only trigger when Instant Chat
          Reply is enabled)
        </p>
      </div>

      <FormActions onCancel={onCancel} submitLabel="Save & Create Reply" />
    </form>
  );
}
