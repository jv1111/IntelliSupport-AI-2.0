import { Building2, Hash } from 'lucide-react';

import { Badge } from '../display/badge';
import type { ChatBoxStatus } from './chat-box';

export type ConversationKind = 'direct-message' | 'inquiry' | 'ticket';

export interface ConversationListItemProps {
  kind: ConversationKind;
  title: string;
  badgeLabel?: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  status?: ChatBoxStatus;
  online?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export function ConversationListItem({
  kind,
  title,
  badgeLabel = 'General Chat',
  subtitle,
  preview,
  updatedAt,
  ticketId,
  status,
  online = false,
  selected = false,
  onSelect,
}: ConversationListItemProps) {
  const isTicket = kind === 'ticket';

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={[
        'flex w-full min-w-0 gap-3 border-b border-border-subtle px-3.5 py-3.5 text-left transition-colors sm:px-4',
        'focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none focus-visible:ring-inset',
        selected
          ? 'bg-brand-50/70 shadow-[inset_3px_0_0_var(--color-brand-600)]'
          : 'hover:bg-surface-hover',
      ].join(' ')}
    >
      <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-text-secondary">
        {isTicket ? (
          <Hash size={20} aria-hidden="true" />
        ) : (
          <Building2 size={19} aria-hidden="true" />
        )}
        {online && (
          <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            {isTicket && ticketId && (
              <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-3xs font-semibold text-text-label">
                #{ticketId}
              </span>
            )}
            {isTicket && status ? (
              <Badge
                size="small"
                variant={status.variant}
                className="shrink-0 px-2 py-0.5 text-3xs"
              >
                {status.label}
              </Badge>
            ) : (
              <Badge
                size="small"
                variant="muted"
                className="shrink-0 px-2 py-0.5 text-3xs"
              >
                {badgeLabel}
              </Badge>
            )}
          </span>
          <span className="shrink-0 text-3xs text-text-muted">{updatedAt}</span>
        </span>

        <span className="mt-1 block truncate text-sm font-semibold text-text-primary">
          {title}
        </span>
        <span className="mt-0.5 block truncate text-xs text-text-secondary">
          {subtitle}
        </span>
        <span className="mt-1 block truncate text-xs text-text-label">
          {preview}
        </span>
      </span>
    </button>
  );
}
