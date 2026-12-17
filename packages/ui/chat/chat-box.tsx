'use client';

import type { ReactNode, Ref } from 'react';
import { MessageCircle } from 'lucide-react';

import { Button } from '../actions/button';
import { SmallBadge, type SmallBadgeVariant } from '../display/small-badge';
import { ChatMessageInput } from './chat-message-input';
import {
  ChatMessageStatusIndicator,
  type ChatMessageStatus,
} from './chat-message-status';
import { ChatTypingIndicator } from './chat-typing-indicator';

export type ChatMessageAuthor = 'contact' | 'customer';

export interface ChatMessage {
  author: ChatMessageAuthor;
  text: string;
  time: string;
  status?: ChatMessageStatus;
  loading?: boolean;
}

export interface ChatBoxStatus {
  label: string;
  variant: SmallBadgeVariant;
}

export interface ChatQuickQuestion {
  id: string;
  label: string;
}

export interface ChatBoxProps {
  ariaLabel: string;
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  icon?: ReactNode;
  online?: boolean;
  status?: ChatBoxStatus;
  notice?: ReactNode;
  headerAction?: ReactNode;
  messages: ChatMessage[];
  messagesRef?: Ref<HTMLDivElement>;
  placeholder?: string;
  className?: string;
  quickQuestions?: ChatQuickQuestion[];
  onQuickQuestionSelect?: (id: string) => void;
  footer?: ReactNode;
  onSendMessage?: (text: string) => void;
  onRetryMessage?: (index: number) => void;
}

export function formatChatTime(date: Date = new Date()) {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function ChatBox({
  ariaLabel,
  title,
  subtitle,
  badgeLabel,
  icon,
  online = false,
  status,
  notice,
  headerAction,
  messages,
  messagesRef,
  placeholder = 'Type your message...',
  className,
  quickQuestions,
  onQuickQuestionSelect,
  footer,
  onSendMessage,
  onRetryMessage,
}: ChatBoxProps) {
  return (
    <section
      aria-label={ariaLabel}
      className={['flex min-w-0 flex-col', className].filter(Boolean).join(' ')}
    >
      <header className="ui-divider-border-b flex min-w-0 items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-text-secondary">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-semibold text-text-primary">
                {title}
              </h2>
              {badgeLabel && (
                <SmallBadge variant="muted" className="px-2 py-0.5 text-3xs">
                  {badgeLabel}
                </SmallBadge>
              )}
            </div>
            {subtitle && (
              <p className="truncate text-xs text-text-secondary">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {online && (
            <span className="hidden items-center gap-1.5 text-xs font-medium text-emerald-700 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Online
            </span>
          )}
          {status && (
            <SmallBadge
              variant={status.variant}
              className="hidden sm:inline-flex"
            >
              {status.label}
            </SmallBadge>
          )}
          {headerAction}
        </div>
      </header>

      {notice && (
        <div className="border-b border-border-subtle px-4 py-3 sm:px-5">
          <div className="rounded-xl border border-border-subtle bg-surface-subtle px-3 py-2 text-center text-xs leading-relaxed text-text-label">
            {notice}
          </div>
        </div>
      )}

      <div
        ref={messagesRef}
        aria-label="Message history"
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-5 sm:px-5"
      >
        {messages.map((message, index) => {
          const isCustomer = message.author === 'customer';

          return (
            <div
              key={`${index}-${message.time}`}
              className={[
                'flex flex-col gap-1',
                isCustomer ? 'items-end' : 'items-start',
              ].join(' ')}
            >
              {message.loading ? (
                <ChatTypingIndicator />
              ) : (
                <p
                  className={[
                    'max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[82%]',
                    isCustomer
                      ? 'border-brand-600 bg-brand-600 text-text-inverse'
                      : 'border-border-subtle bg-surface text-text-primary',
                  ].join(' ')}
                >
                  {message.text}
                </p>
              )}
              <div className="flex items-center gap-2 px-1">
                <time className="text-3xs text-text-muted">{message.time}</time>
                {message.status && (
                  <ChatMessageStatusIndicator
                    status={message.status}
                    failedLabel={isCustomer ? 'Not sent' : 'Failed'}
                    onRetry={
                      isCustomer && onRetryMessage
                        ? () => onRetryMessage(index)
                        : undefined
                    }
                  />
                )}
              </div>
            </div>
          );
        })}

        {quickQuestions && quickQuestions.length > 0 && (
          <div
            role="group"
            aria-label="Quick questions"
            className="flex flex-wrap gap-2 pt-1"
          >
            {quickQuestions.map((question) => (
              <Button
                key={question.id}
                variant="soft"
                size="sm"
                leftIcon={<MessageCircle size={14} />}
                onClick={() => onQuickQuestionSelect?.(question.id)}
              >
                {question.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {footer ?? (
        <ChatMessageInput
          placeholder={placeholder}
          onSendMessage={onSendMessage}
        />
      )}
    </section>
  );
}
