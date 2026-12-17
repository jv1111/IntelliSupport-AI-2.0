'use client';

import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';

import { Button } from '../actions/button';
import { Input } from '../forms/input';

export interface ChatMessageInputProps {
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onSendMessage?: (text: string) => void | boolean | Promise<void | boolean>;
}

export function ChatMessageInput({
  placeholder = 'Type your message...',
  disabled = false,
  className,
  onSendMessage,
}: ChatMessageInputProps) {
  const [draft, setDraft] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = draft.trim();
    if (!text || disabled) return;

    const result = await onSendMessage?.(text);

    if (result !== false) {
      setDraft('');
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={[
        'ui-divider-border-t flex items-center gap-2 p-3 sm:gap-2.5 sm:p-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Input
        aria-label="Type your message"
        autoComplete="off"
        placeholder={placeholder}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        size="md"
        containerClassName="min-w-0 flex-1"
        className="text-sm"
      />
      <Button
        type="submit"
        size="md"
        rightIcon={<Send size={15} aria-hidden="true" />}
        disabled={disabled || !draft.trim()}
        className="h-11 rounded-xl px-3 text-xs sm:px-4 sm:text-sm"
      >
        Send
      </Button>
    </form>
  );
}
