import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';

export interface TextareaProps extends ComponentPropsWithoutRef<'textarea'> {
  label?: ReactNode;
  labelAction?: ReactNode;
  helperText?: ReactNode;
  containerClassName?: string;
  labelClassName?: string;
}

const textareaBaseClassName =
  'w-full resize-y rounded-xl border border-border bg-surface px-3 py-3 text-sm leading-6 text-text-primary transition-[border-color,box-shadow] outline-none placeholder:text-text-subtle focus:border-brand-500 focus:shadow-focus';

const labelBaseClassName = 'text-compact font-semibold text-text-label';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      id,
      label,
      labelAction,
      helperText,
      className,
      containerClassName,
      labelClassName,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const helperTextId = `${textareaId}-helper`;

    const describedBy =
      [ariaDescribedBy, helperText ? helperTextId : undefined]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
      <div className={containerClassName}>
        {(label || labelAction) && (
          <div className="mb-2 flex items-center justify-between gap-3">
            {label && (
              <label
                htmlFor={textareaId}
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

        <textarea
          ref={ref}
          id={textareaId}
          aria-describedby={describedBy}
          className={[textareaBaseClassName, className]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />

        {helperText && (
          <p id={helperTextId} className="mt-1.5 text-xs text-text-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);
