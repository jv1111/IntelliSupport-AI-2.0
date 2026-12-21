'use client';

import { useState } from 'react';

import { ConfirmationModal } from './confirmation-modal';

export interface LogoutConfirmationModalProps {
  open: boolean;
  description: string;
  onLogout: () => Promise<
    { success: true } | { success: false; message: string }
  >;
  onSuccess: () => void | Promise<void>;
  onClose: () => void;
}

export function LogoutConfirmationModal({
  open,
  description,
  onLogout,
  onSuccess,
  onClose,
}: LogoutConfirmationModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await onLogout();

      if (!result.success) {
        setError(result.message);
        return;
      }

      await onSuccess();
      onClose();
    } catch {
      setError('Unable to log out. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmationModal
      open={open}
      variant="danger"
      title="Log out of your account?"
      description={description}
      errorMessage={error ?? undefined}
      confirmLabel={loading ? 'Logging out...' : 'Logout'}
      cancelLabel="Cancel"
      isLoading={loading}
      onConfirm={handleConfirm}
      onClose={handleClose}
    />
  );
}
