'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './button';

export type ConfirmationModalVariant = 'default' | 'danger';
export type ConfirmationModalLayout = 'compact' | 'detailed' | 'wide';

export interface ConfirmationModalProps {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  footerStart?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmationModalVariant;
  layout?: ConfirmationModalLayout;
  isLoading?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const dialogClassNames: Record<ConfirmationModalLayout, string> = {
  compact:
    'w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-auth-card',
  detailed:
    'flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-auth-card',
  wide: 'flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-auth-card',
};

export function ConfirmationModal({
  open,
  title,
  description,
  children,
  footerStart,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  layout = 'compact',
  isLoading = false,
  confirmDisabled = false,
  onConfirm,
  onClose,
}: ConfirmationModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onClose]);

  if (!open) return null;

  const isDetailed = layout !== 'compact';
  const isWide = layout === 'wide';

  const heading = (
    <>
      <h2
        id={titleId}
        className={[
          'font-semibold text-text-primary',
          isDetailed ? 'text-lg' : 'text-base',
        ].join(' ')}
      >
        {title}
      </h2>
      {description && (
        <p
          id={descriptionId}
          className="mt-1.5 text-sm leading-relaxed text-text-muted"
        >
          {description}
        </p>
      )}
    </>
  );

  const actions = (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isLoading}
        onClick={onClose}
      >
        {cancelLabel}
      </Button>
      <Button
        type="button"
        variant={variant === 'danger' ? 'danger' : 'primary'}
        size="sm"
        disabled={isLoading || confirmDisabled}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={dialogClassNames[layout]}
      >
        {isDetailed ? (
          <>
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <div className="min-w-0">{heading}</div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Close"
                disabled={isLoading}
                onClick={onClose}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>

            <div
              className={[
                'ui-divider-border-t min-h-0 flex-1 overflow-y-auto',
                !isWide && 'px-6 py-5',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {children}
            </div>

            <div className="ui-divider-border-t flex items-center justify-end gap-2.5 px-6 py-4">
              {footerStart && (
                <div className="mr-auto min-w-0 truncate text-sm text-text-secondary">
                  {footerStart}
                </div>
              )}
              {actions}
            </div>
          </>
        ) : (
          <>
            {heading}
            {children && <div className="mt-4">{children}</div>}
            <div className="mt-6 flex items-center justify-end gap-2.5">
              {actions}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
