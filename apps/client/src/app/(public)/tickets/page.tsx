import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { TicketPageContent } from '@/components/tickets/ticket-page-content';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';

export default async function TicketsPage() {
  const user = await getClientSession();

  if (!user) {
    redirect(
      `/auth?mode=signin&returnTo=${encodeURIComponent('/tickets')}`,
    );
  }

  return (
    <>
      <ClientTopbar
        username={user.username}
        onLogout={logoutClientAccount}
      />

      <TicketPageContent />
    </>
  );
}

export const instant = false;
