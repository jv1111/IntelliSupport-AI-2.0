'use client';

import { useEffect, useId, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './button';

export interface DeleteConfirmationModalProps {
  open: boolean;
  itemName: string;
  itemType?: string;
  warningMessage?: string;
  confirmPhrase?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  errorMessage?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteConfirmationModal({
  open,
  itemName,
  itemType = 'item',
  warningMessage,
  confirmPhrase = 'DELETE',
  confirmLabel,
  cancelLabel = 'Cancel',
  isLoading = false,
  errorMessage,
  onConfirm,
  onClose,
}: DeleteConfirmationModalProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onClose]);

  if (!open) return null;

  return (
    <DeleteConfirmationDialog
      itemName={itemName}
      itemType={itemType}
      warningMessage={warningMessage}
      confirmPhrase={confirmPhrase}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      isLoading={isLoading}
      errorMessage={errorMessage}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

function DeleteConfirmationDialog({
  itemName,
  itemType,
  warningMessage,
  confirmPhrase,
  confirmLabel,
  cancelLabel,
  isLoading,
  errorMessage,
  onConfirm,
  onClose,
}: Omit<DeleteConfirmationModalProps, 'open'>) {
  const titleId = useId();
  const warningId = useId();
  const inputId = useId();
  const [confirmationValue, setConfirmationValue] = useState('');
  const resolvedConfirmLabel = confirmLabel ?? `Delete ${itemType}`;
  const canConfirm = confirmationValue === confirmPhrase && !isLoading;
  const details =
    warningMessage ??
    `This will permanently delete ${itemName} and all associated data.`;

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
        aria-describedby={warningId}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-auth-card"
      >
        <div className="px-5 pt-6 pb-5 sm:px-6">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-feedback-danger/10 text-feedback-danger-strong">
              <AlertTriangle size={20} aria-hidden="true" />
            </span>
            <p className="mt-2.5 text-sm font-semibold text-feedback-danger-strong">
              Delete {itemType}
            </p>
            <h2
              id={titleId}
              className="mt-2 text-lg leading-6 font-semibold text-text-primary"
            >
              Delete {itemName}?
            </h2>
          </div>

          <div
            id={warningId}
            className="mt-5 flex gap-2.5 rounded-xl border border-feedback-danger/20 bg-feedback-danger/10 px-3.5 py-3 text-sm leading-5 text-feedback-danger-strong"
          >
            <AlertTriangle
              size={16}
              aria-hidden="true"
              className="mt-0.5 shrink-0"
            />
            <p>
              <span className="font-semibold">
                Warning: This action cannot be undone.
              </span>{' '}
              {details}
            </p>
          </div>

          <p className="mt-5 text-sm leading-5 text-text-primary">
            To confirm deletion, type{' '}
            <span className="font-semibold">&quot;{confirmPhrase}&quot;</span>{' '}
            in the field below:
          </p>

          <label
            htmlFor={inputId}
            className="mt-3 block text-xs font-medium text-text-secondary"
          >
            Type {confirmPhrase} to confirm
          </label>
          <input
            id={inputId}
            type="text"
            value={confirmationValue}
            onChange={(event) => setConfirmationValue(event.target.value)}
            autoFocus
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={isLoading}
            className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary transition-[border-color,box-shadow] outline-none placeholder:text-text-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          />
          {errorMessage && (
            <p
              role="alert"
              className="mt-3 text-xs text-feedback-danger-strong"
            >
              {errorMessage}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle px-5 py-4 sm:px-6">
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
            variant="danger"
            size="sm"
            disabled={!canConfirm}
            onClick={onConfirm}
          >
            {isLoading ? 'Deleting...' : resolvedConfirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
