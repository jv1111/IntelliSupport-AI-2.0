import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { TicketPageContent } from '@/components/tickets/ticket-page-content';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import { getClientSupportTickets } from '@/services/tickets/ticket-actions';

interface TicketsPageProps {
  params: Promise<{
    storeName: string;
  }>;
}

export default async function TicketsPage({ params }: TicketsPageProps) {
  const { storeName } = await params;
  const user = await getClientSession();
  const returnTo = `/tickets/${encodeURIComponent(storeName)}`;

  if (!user) {
    redirect(`/auth?mode=signin&returnTo=${encodeURIComponent(returnTo)}`);
  }

  const tickets = await getClientSupportTickets(storeName);

  return (
    <>
      <ClientTopbar username={user.username} onLogout={logoutClientAccount} />

      <TicketPageContent tickets={tickets} storeName={storeName} />
    </>
  );
}

export const instant = false;
