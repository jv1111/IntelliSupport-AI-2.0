'use client';

import type { ReactNode } from 'react';
import { Check, CircleAlert, Clock, RotateCw } from 'lucide-react';

export type ChatMessageStatus = 'SENDING' | 'SENT' | 'PENDING' | 'FAILED';

export interface ChatMessageStatusIndicatorProps {
  status: ChatMessageStatus;
  failedLabel?: string;
  className?: string;
  onRetry?: () => void;
}

interface StatusConfig {
  label: string;
  className: string;
  icon: ReactNode;
}

const iconSize = 12;

const statusConfigs: Record<ChatMessageStatus, StatusConfig> = {
  SENDING: {
    label: 'Sending...',
    className: 'text-brand-600',
    icon: <Clock size={iconSize} />,
  },
  SENT: {
    label: 'Sent',
    className: 'text-brand-600',
    icon: <Check size={iconSize} />,
  },
  PENDING: {
    label: 'Pending',
    className: 'text-text-muted',
    icon: <Clock size={iconSize} />,
  },
  FAILED: {
    label: 'Failed',
    className: 'text-feedback-danger-strong',
    icon: <CircleAlert size={iconSize} />,
  },
};

export function ChatMessageStatusIndicator({
  status,
  failedLabel,
  className,
  onRetry,
}: ChatMessageStatusIndicatorProps) {
  const config = statusConfigs[status];
  const label = status === 'FAILED' && failedLabel ? failedLabel : config.label;

  return (
    <span
      className={[
        'inline-flex items-center gap-1 text-3xs',
        config.className,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span aria-hidden="true" className="inline-flex shrink-0 items-center">
        {config.icon}
      </span>
      {label}
      {status === 'FAILED' && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ml-1 inline-flex items-center gap-0.5 font-medium underline underline-offset-2 hover:no-underline"
        >
          <RotateCw size={10} aria-hidden="true" />
          Retry
        </button>
      )}
    </span>
  );
}
