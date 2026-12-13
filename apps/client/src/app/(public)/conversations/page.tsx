import { Suspense } from 'react';
import { ConversationPageContent } from '@/components/conversations/conversation-page-content';

type ConversationsPageProps = {
  searchParams: Promise<{
    ticket?: string | string[];
  }>;
};

async function ConversationsContent({ searchParams }: ConversationsPageProps) {
  const { ticket } = await searchParams;

  return (
    <ConversationPageContent
      initialTicketId={Array.isArray(ticket) ? ticket[0] : ticket}
    />
  );
}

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

export default function ConversationsPage({
  searchParams,
}: ConversationsPageProps) {
  return (
    <Suspense fallback={<ConversationsFallback />}>
      <ConversationsContent searchParams={searchParams} />
    </Suspense>
  );
}
