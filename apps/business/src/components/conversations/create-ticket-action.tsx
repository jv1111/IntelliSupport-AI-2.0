'use client';

import { useState } from 'react';
import { Ticket } from 'lucide-react';

import { Button, ConfirmationModal } from '@intellisupport/ui';

interface CreateTicketActionProps {
  customerName: string;
  onConfirm: () => Promise<string | null>;
}

export function CreateTicketAction({
  customerName,
  onConfirm,
}: CreateTicketActionProps) {
  const [open, setOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpen = () => {
    setErrorMessage(null);
    setOpen(true);
  };

  const handleConfirm = async () => {
    setIsCreating(true);
    setErrorMessage(null);

    try {
      const error = await onConfirm();

      if (error) {
        setErrorMessage(error);
      } else {
        setOpen(false);
      }
    } catch {
      setErrorMessage('Unable to create the support ticket. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        leftIcon={<Ticket size={15} />}
        onClick={handleOpen}
      >
        Create Ticket
      </Button>

      <ConfirmationModal
        open={open}
        title="Create support ticket?"
        description={`This conversation with ${customerName} will move to Tickets.`}
        errorMessage={errorMessage}
        confirmLabel={isCreating ? 'Creating...' : 'Create Ticket'}
        isLoading={isCreating}
        onConfirm={() => void handleConfirm()}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
