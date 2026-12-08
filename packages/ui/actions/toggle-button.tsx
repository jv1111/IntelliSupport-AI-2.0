'use client';

import type { ComponentPropsWithoutRef } from 'react';

import { buttonBaseClassName } from './button';

export type ToggleButtonVariant = 'neutral' | 'bookmark';

export interface ToggleButtonProps extends Omit<
  ComponentPropsWithoutRef<'button'>,
  'aria-pressed' | 'onClick' | 'onToggle' | 'type'
> {
  variant?: ToggleButtonVariant;
  isToggled: boolean;
  onToggle: (isToggled: boolean) => void;
}

const variantClasses: Record<
  ToggleButtonVariant,
  { active: string; inactive: string } | string
> = {
  neutral: {
    active: 'border border-brand-200 bg-brand-50 text-brand-700',
    inactive:
      'border border-border bg-surface/90 text-text-muted hover:border-brand-200 hover:text-brand-700',
  },
  bookmark:
    'border border-feedback-danger/20 bg-surface/10 text-feedback-danger-strong',
};

export function ToggleButton({
  variant = 'neutral',
  isToggled,
  onToggle,
  className,
  children,
  ...props
}: ToggleButtonProps) {
  const variantClass = variantClasses[variant];
  const stateClass =
    typeof variantClass === 'string'
      ? variantClass
      : variantClass[isToggled ? 'active' : 'inactive'];

  return (
    <button
      type="button"
      aria-pressed={isToggled}
      onClick={() => onToggle(!isToggled)}
      className={[
        buttonBaseClassName,
        'size-9 rounded-lg p-0',
        'hover:scale-105 active:scale-90',
        stateClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  );
}
