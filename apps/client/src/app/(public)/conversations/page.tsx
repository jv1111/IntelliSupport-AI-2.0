import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { ConversationPageContent } from '@/components/conversations/conversation-page-content';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';

type ConversationsPageProps = {
  searchParams: Promise<{
    ticket?: string | string[];
  }>;
};

function ConversationsFallback() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="client-container flex flex-1 flex-col py-6 sm:py-8">
        <p role="status" className="text-sm text-text-muted">
          Loading conversations...
        </p>
      </div>
    </main>
  );
}

export default async function ConversationsPage({
  searchParams,
}: ConversationsPageProps) {
  const { ticket } = await searchParams;

  const initialTicketId = Array.isArray(ticket) ? ticket[0] : ticket;

  const user = await getClientSession();

  if (!user) {
    const destination = initialTicketId
      ? `/conversations?ticket=${encodeURIComponent(initialTicketId)}`
      : '/conversations';

    redirect(
      `/auth?mode=signin&returnTo=${encodeURIComponent(destination)}`,
    );
  }

  return (
    <>
      <ClientTopbar
        username={user.username}
        onLogout={logoutClientAccount}
      />

      <Suspense fallback={<ConversationsFallback />}>
        <ConversationPageContent initialTicketId={initialTicketId} />
      </Suspense>
    </>
  );
}

export const instant = false;
