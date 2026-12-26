'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  CreateSupportTicketInput,
  SupportTicketRecord,
  UpdateSupportTicketInput,
} from '@/services/support-tickets/types';

type SupportTicketMutationResult =
  | { success: true; ticket: SupportTicketRecord }
  | { success: false; message: string };

type SupportTicketDeleteResult =
  { success: true } | { success: false; message: string };

interface UseSupportTicketsOptions {
  getSupportTickets: () => Promise<SupportTicketRecord[]>;
  createSupportTicket: (
    input: CreateSupportTicketInput,
  ) => Promise<SupportTicketMutationResult>;
  updateSupportTicket: (
    id: string,
    input: UpdateSupportTicketInput,
  ) => Promise<SupportTicketMutationResult>;
  deleteSupportTicket: (id: string) => Promise<SupportTicketDeleteResult>;
}

export function useSupportTickets({
  getSupportTickets,
  createSupportTicket,
  updateSupportTicket,
  deleteSupportTicket,
}: UseSupportTicketsOptions) {
  const [tickets, setTickets] = useState<SupportTicketRecord[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void getSupportTickets()
      .then((records) => {
        if (active) {
          setTickets(records);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        console.error('Unable to load support tickets.', error);

        setLoadError(
          error instanceof Error
            ? error.message
            : 'Unable to load support tickets. Please try again.',
        );
      });

    return () => {
      active = false;
    };
  }, [getSupportTickets]);

  const ticketsByConversation = useMemo(
    () =>
      new Map(
        (tickets ?? []).flatMap((ticket) =>
          ticket.conversationId
            ? [[ticket.conversationId, ticket] as const]
            : [],
        ),
      ),
    [tickets],
  );

  const createTicket = useCallback(
    async (input: CreateSupportTicketInput): Promise<string | null> => {
      try {
        const result = await createSupportTicket(input);

        if (!result.success) {
          return result.message;
        }

        setTickets((current) => [
          result.ticket,
          ...(current ?? []).filter((ticket) => ticket.id !== result.ticket.id),
        ]);

        return null;
      } catch (error) {
        console.error('Unable to create the support ticket.', error);

        return 'Unable to create the support ticket. Please try again.';
      }
    },
    [createSupportTicket],
  );

  const updateTicket = useCallback(
    async (
      id: string,
      input: UpdateSupportTicketInput,
    ): Promise<string | null> => {
      try {
        const result = await updateSupportTicket(id, input);

        if (!result.success) {
          return result.message;
        }

        setTickets(
          (current) =>
            current?.map((ticket) =>
              ticket.id === id ? result.ticket : ticket,
            ) ?? null,
        );

        return null;
      } catch (error) {
        console.error('Unable to update the support ticket.', error);

        return 'Unable to update the support ticket. Please try again.';
      }
    },
    [updateSupportTicket],
  );

  const deleteTicket = useCallback(
    async (id: string): Promise<string | null> => {
      try {
        const result = await deleteSupportTicket(id);

        if (!result.success) {
          return result.message;
        }

        setTickets(
          (current) => current?.filter((ticket) => ticket.id !== id) ?? null,
        );

        return null;
      } catch (error) {
        console.error('Unable to delete the support ticket.', error);

        return 'Unable to delete the support ticket. Please try again.';
      }
    },
    [deleteSupportTicket],
  );

  return {
    tickets,
    loadError,
    ticketsByConversation,
    createTicket,
    updateTicket,
    deleteTicket,
  };
}
