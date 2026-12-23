import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { ConversationPageContent } from '@/components/conversations/conversation-page-content';
import { PageHeader } from '@/components/page-header';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import {
  getOrCreateClientGeneralConversation,
  sendClientGeneralConversationMessage,
} from '@/services/conversations/conversation-actions';

interface ConversationsPageProps {
  params: Promise<{
    storeName: string;
  }>;
  searchParams: Promise<{
    ticket?: string | string[];
  }>;
}

function ConversationsFallback() {
  return (
    <div className="mt-6 flex min-h-136 items-center justify-center">
      <p role="status" className="text-sm text-text-muted">
        Loading conversations...
      </p>
    </div>
  );
}

export default async function ConversationsPage({
  params,
  searchParams,
}: ConversationsPageProps) {
  const { storeName } = await params;
  const { ticket } = await searchParams;
  const initialTicketId = Array.isArray(ticket) ? ticket[0] : ticket;
  const user = await getClientSession();
  const route = `/conversations/${encodeURIComponent(storeName)}`;
  const returnTo = initialTicketId
    ? `${route}?ticket=${encodeURIComponent(initialTicketId)}`
    : route;

  if (!user) {
    redirect(`/auth?mode=signin&returnTo=${encodeURIComponent(returnTo)}`);
  }

  return (
    <>
      <ClientTopbar username={user.username} onLogout={logoutClientAccount} />

      <main className="flex flex-1 flex-col">
        <div className="client-container flex flex-1 flex-col py-6 sm:py-8">
          <PageHeader
            title="Messages"
            description="Direct messaging with account managers, vendors, and technical specialists."
          />

          <Suspense fallback={<ConversationsFallback />}>
            <ConversationPageContent
              storeName={storeName}
              getOrCreateConversation={getOrCreateClientGeneralConversation}
              sendConversationMessage={sendClientGeneralConversationMessage}
            />
          </Suspense>
        </div>
      </main>
    </>
  );
}

export const instant = false;
