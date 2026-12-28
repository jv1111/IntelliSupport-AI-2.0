import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'accent'
  | 'muted'
  | 'active'
  | 'warning'
  | 'info'
  | 'success'
  | 'danger';

export type BadgeSize = 'normal' | 'small';

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  variant: BadgeVariant;
  size?: BadgeSize;
  children: ReactNode;
}

const baseClassName = 'inline-flex items-center rounded-full font-medium';

const sizeClasses: Record<BadgeSize, string> = {
  normal: 'px-4 py-2 text-xs',
  small: 'px-2.5 py-1 text-2xs',
};

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    'text-hero-text-muted bg-overlay-surface border border-overlay-border',
  accent:
    'gap-2.5 mb-7 text-brand-300 bg-brand-soft border border-brand-subtle',
  muted: 'bg-surface-muted text-text-label',
  active: 'bg-brand-100 text-brand-700',
  warning: 'bg-amber-100 text-amber-800',
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-emerald-100 text-emerald-800',
  danger: 'bg-rose-100 text-rose-800',
};

const accentIndicatorClassName =
  'h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400 shadow-brand-ring';

export function Badge({
  variant,
  size = 'normal',
  children,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        baseClassName,
        sizeClasses[size],
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {variant === 'accent' && <span className={accentIndicatorClassName} />}
      {children}
    </span>
  );
}
