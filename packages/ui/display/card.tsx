import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type CardVariant = 'default' | 'compact' | 'panel';

export interface CardProps extends ComponentPropsWithoutRef<'div'> {
  variant?: CardVariant;
}

const variantClasses: Record<CardVariant, string> = {
  default: 'rounded-3xl border border-border-subtle bg-surface',
  compact: 'rounded-2xl border border-border bg-surface',
  panel: 'rounded-xl border border-border bg-surface shadow-sm',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { variant = 'default', className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={[variantClasses[variant], className].filter(Boolean).join(' ')}
      {...props}
    />
  );
});
