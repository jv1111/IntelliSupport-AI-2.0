import type { ReactNode } from 'react';

export interface SuccessMessageProps {
  message?: ReactNode;
  className?: string;
  id?: string;
}

export function SuccessMessage({
  message,
  className,
  id,
}: SuccessMessageProps) {
  if (!message) return null;

  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      className={[
        'rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-sm leading-5 text-brand-700',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <p className="min-w-0">{message}</p>
    </div>
  );
}
