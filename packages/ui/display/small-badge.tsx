import type { ComponentPropsWithoutRef } from 'react';

export type SmallBadgeVariant =
  'muted' | 'active' | 'warning' | 'info' | 'success' | 'danger';

export interface SmallBadgeProps extends ComponentPropsWithoutRef<'span'> {
  variant: SmallBadgeVariant;
}

const baseClassName =
  'inline-flex items-center rounded-full px-2.5 py-1 text-2xs font-medium';

const variantClasses: Record<SmallBadgeVariant, string> = {
  muted: 'bg-surface-muted text-text-label',
  active: 'bg-brand-100 text-brand-700',
  warning: 'bg-amber-100 text-amber-800',
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-emerald-100 text-emerald-800',
  danger: 'bg-rose-100 text-rose-800',
};

export function SmallBadge({ variant, className, ...props }: SmallBadgeProps) {
  return (
    <span
      className={[baseClassName, variantClasses[variant], className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
