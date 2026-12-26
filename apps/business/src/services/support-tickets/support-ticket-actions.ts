'use server';

import { revalidatePath } from 'next/cache';

import { requestBusinessGraphQL } from '../business-graphql';
import { supportTicketFields } from './graphql';
import type {
  CreateSupportTicketInput,
  SupportTicketRecord,
  UpdateSupportTicketInput,
} from './types';

interface SupportTicketsQueryData {
  supportTickets?: SupportTicketRecord[] | null;
}

interface CreateSupportTicketMutationData {
  createSupportTicket?: SupportTicketRecord | null;
}

interface UpdateSupportTicketMutationData {
  updateSupportTicket?: SupportTicketRecord | null;
}

interface DeleteSupportTicketMutationData {
  deleteSupportTicket?: boolean | null;
}

export async function getBusinessSupportTickets(): Promise<
  SupportTicketRecord[]
> {
  const result = await requestBusinessGraphQL<
    SupportTicketsQueryData,
    Record<string, never>
  >(
    `query SupportTickets {
      supportTickets {
        ${supportTicketFields}
      }
    }`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  const tickets = result.data.supportTickets;

  if (!Array.isArray(tickets)) {
    throw new Error('Unable to load support tickets. Please try again.');
  }

  return tickets;
}

export async function createBusinessSupportTicket(
  input: CreateSupportTicketInput,
) {
  const result = await requestBusinessGraphQL<
    CreateSupportTicketMutationData,
    { input: CreateSupportTicketInput }
  >(
    `mutation CreateSupportTicket($input: CreateSupportTicketInput!) {
      createSupportTicket(input: $input) {
        ${supportTicketFields}
      }
    }`,
    { input },
  );

  if (!result.success) {
    return result;
  }

  const ticket = result.data.createSupportTicket;

  if (!ticket) {
    return {
      success: false as const,
      message: 'Unable to create the support ticket. Please try again.',
    };
  }

  revalidatePath('/support-tickets');

  return { success: true as const, ticket };
}

export async function updateBusinessSupportTicket(
  id: string,
  input: UpdateSupportTicketInput,
) {
  const result = await requestBusinessGraphQL<
    UpdateSupportTicketMutationData,
    { id: string; input: UpdateSupportTicketInput }
  >(
    `mutation UpdateSupportTicket(
      $id: ID!
      $input: UpdateSupportTicketInput!
    ) {
      updateSupportTicket(id: $id, input: $input) {
        ${supportTicketFields}
      }
    }`,
    { id, input },
  );

  if (!result.success) {
    return result;
  }

  const ticket = result.data.updateSupportTicket;

  if (!ticket) {
    return {
      success: false as const,
      message: 'Unable to update the support ticket. Please try again.',
    };
  }

  revalidatePath('/support-tickets');

  return { success: true as const, ticket };
}

export async function deleteBusinessSupportTicket(id: string) {
  const result = await requestBusinessGraphQL<
    DeleteSupportTicketMutationData,
    { id: string }
  >('mutation DeleteSupportTicket($id: ID!) { deleteSupportTicket(id: $id) }', {
    id,
  });

  if (!result.success) {
    return result;
  }

  if (!result.data.deleteSupportTicket) {
    return {
      success: false as const,
      message: 'Unable to delete the support ticket. Please try again.',
    };
  }

  revalidatePath('/support-tickets');

  return { success: true as const };
}
