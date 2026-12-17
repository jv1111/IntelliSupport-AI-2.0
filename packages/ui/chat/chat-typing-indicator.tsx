'use client';

import { DotLoader } from 'react-spinners';

export interface ChatTypingIndicatorProps {
  className?: string;
}

export function ChatTypingIndicator({ className }: ChatTypingIndicatorProps) {
  return (
    <div
      role="status"
      aria-label="Waiting for a reply"
      className={[
        'inline-flex items-center rounded-2xl bg-surface px-4 py-3.5 text-brand-600',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <DotLoader size={18} color="currentColor" />
    </div>
  );
}
