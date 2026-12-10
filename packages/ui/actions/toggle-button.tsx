'use client';

import type { ComponentPropsWithoutRef } from 'react';

import { buttonBaseClassName } from './button';

export type ToggleButtonVariant =
  'neutral' | 'bookmark' | 'accordion' | 'switch';

export interface ToggleButtonProps extends Omit<
  ComponentPropsWithoutRef<'button'>,
  'aria-expanded' | 'aria-pressed' | 'onClick' | 'onToggle' | 'type'
> {
  variant?: ToggleButtonVariant;
  isToggled: boolean;
  onToggle: (isToggled: boolean) => void;
}

const neutralStateClasses = {
  active: 'border border-brand-200 bg-brand-50 text-brand-700',
  inactive:
    'border border-border bg-surface/90 text-text-muted hover:border-brand-200 hover:text-brand-700',
};

const switchStateClasses = {
  active: 'border border-transparent bg-brand-600 hover:bg-brand-700',
  inactive: 'border border-transparent bg-border-strong hover:bg-text-subtle',
};

const variantClasses: Record<
  ToggleButtonVariant,
  { active: string; inactive: string } | string
> = {
  neutral: neutralStateClasses,
  switch: switchStateClasses,
  bookmark:
    'border border-feedback-danger/20 bg-surface/10 text-feedback-danger-strong',
  accordion: 'bg-transparent text-text-primary hover:bg-surface-subtle',
};

const layoutClasses: Record<ToggleButtonVariant, string> = {
  neutral: 'size-9 rounded-lg p-0 hover:scale-105 active:scale-90',
  bookmark: 'size-9 rounded-lg p-0 hover:scale-105 active:scale-90',
  switch: 'h-5 w-9 shrink-0 rounded-full p-0 hover:scale-105 active:scale-90',
  accordion:
    'h-11 w-full justify-start gap-2 rounded-none px-3.5 text-sm font-semibold focus-visible:ring-inset',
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
  const toggleAria =
    variant === 'accordion'
      ? { 'aria-expanded': isToggled }
      : { 'aria-pressed': isToggled };
  const thumbClass = [
    'block size-3.5 rounded-full bg-white shadow-sm transition-transform',
    isToggled ? 'translate-x-1.5' : '-translate-x-1.5',
  ].join(' ');

  return (
    <button
      type="button"
      {...toggleAria}
      onClick={() => onToggle(!isToggled)}
      className={[
        buttonBaseClassName,
        layoutClasses[variant],
        stateClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {variant === 'switch' ? (
        <span aria-hidden="true" className={thumbClass} />
      ) : (
        children
      )}
    </button>
  );
}
