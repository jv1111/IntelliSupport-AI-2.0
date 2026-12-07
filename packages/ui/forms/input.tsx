import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<
  ComponentPropsWithoutRef<'input'>,
  'size'
> {
  label?: ReactNode;
  labelAction?: ReactNode;
  leadingIcon?: ReactNode;
  trailingAdornment?: ReactNode;
  helperText?: ReactNode;
  error?: ReactNode;
  size?: InputSize;
  containerClassName?: string;
  labelClassName?: string;
}

const containerBaseClassName =
  'group flex items-center gap-2.5 rounded-xl border bg-surface-subtle transition-[border-color,box-shadow,background-color] duration-150 ease-in hover:border-border-strong focus-within:bg-surface focus-within:shadow-focus has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60';

const inputBaseClassName =
  'h-full min-w-0 w-full border-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-subtle disabled:cursor-not-allowed';

const labelBaseClassName = 'text-compact font-semibold text-text-label';

const messageBaseClassName = 'mt-1.5 text-xs';

const sizeClasses: Record<InputSize, string> = {
  sm: 'h-10 px-3',
  md: 'h-11 px-3.5',
  lg: 'h-12 px-4',
};

const stateClasses = {
  default: 'border-border focus-within:border-brand-500',
  error: 'border-feedback-danger focus-within:border-feedback-danger',
};

const messageStateClasses = {
  default: 'text-text-muted',
  error: 'text-feedback-danger-strong',
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    labelAction,
    leadingIcon,
    trailingAdornment,
    helperText,
    error,
    size = 'md',
    className,
    containerClassName,
    labelClassName,
    disabled,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const message = error ?? helperText;
  const messageId = `${inputId}-message`;
  const state = error ? 'error' : 'default';

  const describedBy =
    [ariaDescribedBy, message ? messageId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={containerClassName}>
      {(label || labelAction) && (
        <div className="mb-2 flex items-center justify-between gap-3">
          {label && (
            <label
              htmlFor={inputId}
              className={[labelBaseClassName, labelClassName]
                .filter(Boolean)
                .join(' ')}
            >
              {label}
            </label>
          )}

          {labelAction}
        </div>
      )}

      <div
        className={[
          containerBaseClassName,
          sizeClasses[size],
          stateClasses[state],
        ].join(' ')}
      >
        {leadingIcon && (
          <span
            className="inline-flex shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={[inputBaseClassName, className].filter(Boolean).join(' ')}
          {...props}
        />

        {trailingAdornment && (
          <span className="inline-flex shrink-0 items-center justify-center">
            {trailingAdornment}
          </span>
        )}
      </div>

      {message && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={[messageBaseClassName, messageStateClasses[state]].join(
            ' ',
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
});
