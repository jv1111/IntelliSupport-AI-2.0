import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

export type ErrorMessageVariant = 'banner' | 'inline' | 'field';

export interface ErrorMessageProps {
  message?: ReactNode;
  variant?: ErrorMessageVariant;
  className?: string;
  id?: string;
}

const variantClassNames: Record<ErrorMessageVariant, string> = {
  banner:
    'flex items-start gap-2.5 rounded-lg border border-feedback-danger/30 bg-feedback-danger/10 px-3 py-2 text-sm leading-5 text-feedback-danger-strong',
  inline:
    'flex items-start gap-2 rounded-lg border border-feedback-danger/20 bg-feedback-danger/5 px-3 py-2 text-sm leading-5 text-feedback-danger-strong',
  field: 'mt-1.5 text-xs leading-4 text-feedback-danger-strong',
};

export function ErrorMessage({
  message,
  variant = 'banner',
  className,
  id,
}: ErrorMessageProps) {
  if (!message) return null;

  const resolvedClassName = [variantClassNames[variant], className]
    .filter(Boolean)
    .join(' ');

  if (variant === 'field') {
    return (
      <p id={id} role="alert" className={resolvedClassName}>
        {message}
      </p>
    );
  }

  return (
    <div id={id} role="alert" className={resolvedClassName}>
      <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <p className="min-w-0">{message}</p>
    </div>
  );
}
