import { ConversationPageContent } from '@/components/conversations/conversation-page-content';

export default async function ConversationsPage({
  searchParams,
}: {
  searchParams: Promise<{ ticket?: string | string[] }>;
}) {
  const { ticket } = await searchParams;

  return (
    <ConversationPageContent
      initialTicketId={Array.isArray(ticket) ? ticket[0] : ticket}
    />
  );
}
