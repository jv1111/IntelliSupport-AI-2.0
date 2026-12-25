import { Card, type CardVariant } from '../display/card';
import type { ChatMessage } from './chat-box';
import { ChatMessageStatusIndicator } from './chat-message-status';
import { ChatTypingIndicator } from './chat-typing-indicator';

export interface ChatMessageItemProps {
  message: ChatMessage;
  onRetry?: () => void;
}

interface SenderStyle {
  card: CardVariant;
  label: string;
}

const senderStyles = {
  own: { card: 'bubbleOwn', label: 'text-brand-600' },
  other: { card: 'bubbleOther', label: 'text-text-secondary' },
  ai: { card: 'bubbleAi', label: 'text-violet-700' },
  'auto-reply': { card: 'bubbleAutoReply', label: 'text-amber-700' },
} satisfies Record<string, SenderStyle>;

export function ChatMessageItem({ message, onRetry }: ChatMessageItemProps) {
  const isOwnMessage = message.author === 'customer';
  const isEndAligned = message.align ? message.align === 'end' : isOwnMessage;
  const style = senderStyles[message.tone ?? (isOwnMessage ? 'own' : 'other')];

  return (
    <div
      className={[
        'flex flex-col gap-1',
        isEndAligned ? 'items-end' : 'items-start',
      ].join(' ')}
    >
      <span className={['px-1 text-[11px] font-medium', style.label].join(' ')}>
        {message.senderLabel ?? (isOwnMessage ? 'You' : 'Contact')}
        {' • '}
        <time>{message.time}</time>
      </span>
      {message.loading ? (
        <ChatTypingIndicator />
      ) : (
        <Card
          variant={style.card}
          className="max-w-[90%] px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[82%]"
        >
          {message.text}
        </Card>
      )}
      {message.status && (
        <div className="px-1">
          <ChatMessageStatusIndicator
            status={message.status}
            failedLabel={isOwnMessage ? 'Not sent' : 'Failed'}
            onRetry={isOwnMessage ? onRetry : undefined}
          />
        </div>
      )}
    </div>
  );
}
