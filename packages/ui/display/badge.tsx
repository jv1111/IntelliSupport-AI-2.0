import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'accent';

export interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const baseClassName =
  'inline-flex items-center rounded-full px-4 py-2 text-xs font-medium';

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    'text-hero-text-muted bg-overlay-surface border border-overlay-border',
  accent:
    'gap-2.5 mb-7 text-brand-300 bg-brand-soft border border-brand-subtle',
};

const accentIndicatorClassName =
  'h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400 shadow-brand-ring';

export function Badge({ variant, children, className }: BadgeProps) {
  return (
    <div
      className={[baseClassName, variantClasses[variant], className]
        .filter(Boolean)
        .join(' ')}
    >
      {variant === 'accent' && <span className={accentIndicatorClassName} />}
      {children}
    </div>
  );
}
