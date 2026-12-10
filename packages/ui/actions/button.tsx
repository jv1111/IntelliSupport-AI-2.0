import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';

export type ButtonVariant =
  | 'primary'
  | 'danger'
  | 'danger-soft'
  | 'danger-text'
  | 'muted'
  | 'outline'
  | 'ghost'
  | 'text'
  | 'soft'
  | 'tab';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'tab';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  active?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const buttonBaseClassName =
  'inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap font-medium transition-[background-color,border-color,color,box-shadow,scale] duration-200 ease-in-out focus-visible:ring-4 focus-visible:ring-brand-500/20 focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-0 bg-linear-to-br from-brand-600 to-brand-700 text-text-inverse shadow-brand-button active:shadow-brand-button',

  danger:
    'border-0 bg-feedback-danger-strong text-text-inverse shadow-none hover:bg-feedback-danger hover:shadow-none active:bg-feedback-danger-strong',

  'danger-soft':
    'border-0 bg-feedback-danger/10 text-feedback-danger-strong shadow-none hover:bg-feedback-danger/15 active:bg-feedback-danger/20',

  'danger-text':
    'border border-transparent bg-transparent text-feedback-danger-strong hover:bg-transparent hover:underline hover:underline-offset-4 active:bg-transparent',

  muted:
    'border-0 bg-surface-muted text-text-label shadow-none hover:bg-border-subtle hover:text-text-primary active:bg-border',

  outline:
    'border border-border bg-surface text-text-primary hover:border-brand-200 hover:bg-brand-50 active:bg-brand-100',

  ghost:
    'border border-transparent bg-transparent text-text-muted hover:bg-surface-muted hover:text-text-primary active:bg-border-subtle',

  text: 'border border-transparent bg-transparent text-brand-600 hover:bg-transparent hover:text-brand-700 hover:underline hover:underline-offset-4 active:bg-transparent',

  soft: 'border-0 bg-brand-50 text-brand-600 shadow-none hover:bg-brand-100 hover:text-brand-700 active:bg-brand-200',

  tab: 'border font-semibold transition-all duration-150',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 rounded-xl px-3 text-xs',
  md: 'h-11 rounded-xl px-4 text-sm',
  lg: 'h-12 rounded-xl px-5 text-sm',
  icon: 'h-8 w-8 rounded-xl p-1',
  tab: 'h-auto rounded-lg px-3 py-2.5 text-compact',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      active = false,
      leftIcon,
      rightIcon,
      className,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) {
    const tabState =
      variant === 'tab'
        ? active
          ? 'border-brand-200 bg-surface text-brand-700 shadow-tab hover:border-brand-300 hover:text-brand-800'
          : 'border-transparent bg-transparent text-text-label hover:border-brand-200 hover:bg-surface/75 hover:text-brand-700 active:bg-brand-50'
        : '';

    return (
      <button
        ref={ref}
        type={type}
        className={[
          buttonBaseClassName,
          'hover:scale-101 active:scale-99',
          variantClasses[variant],
          sizeClasses[size],
          tabState,
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {leftIcon && (
          <span
            className="inline-flex shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        {children}

        {rightIcon && (
          <span
            className="inline-flex shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);
