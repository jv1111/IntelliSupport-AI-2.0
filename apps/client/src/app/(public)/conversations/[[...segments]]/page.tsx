import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { ConversationPageContent } from '@/components/conversations/conversation-page-content';
import { PageHeader } from '@/components/page-header';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import {
  getOrCreateClientGeneralConversation,
  getClientConversations,
  sendClientGeneralConversationMessage,
  sendClientInquiryMessage,
  getClientInquiryInstantChatReplyEnabled,
  getClientInquiryBotQuestions,
  sendClientInquiryBotReply,
  sendClientInquiryGeminiReply,
  restartClientInquiryBot,
} from '@/services/conversations/conversation-actions';

interface ConversationsPageProps {
  params: Promise<{
    segments?: string[];
  }>;
  searchParams: Promise<{
    inquiryProductId?: string | string[];
    inquiryProductName?: string | string[];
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
  const { segments = [] } = await params;
  const { inquiryProductId, inquiryProductName } = await searchParams;

  const storeName = segments.at(-1);

  if (!storeName || segments.length > 2) {
    notFound();
  }

  const initialConversationId = segments.length === 2 ? segments[0] : undefined;
  const initialInquiryProductId = Array.isArray(inquiryProductId)
    ? inquiryProductId[0]
    : inquiryProductId;
  const initialInquiryProductName = Array.isArray(inquiryProductName)
    ? inquiryProductName[0]
    : inquiryProductName;

  const initialInquiry = initialInquiryProductId
    ? {
        productId: initialInquiryProductId,
        productName: initialInquiryProductName || 'Product inquiry',
      }
    : undefined;

  const user = await getClientSession();
  const route = `/conversations/${segments
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;
  const returnParams = new URLSearchParams();

  if (initialInquiryProductId) {
    returnParams.set('inquiryProductId', initialInquiryProductId);
  }

  if (initialInquiryProductName) {
    returnParams.set('inquiryProductName', initialInquiryProductName);
  }

  const query = returnParams.toString();
  const returnTo = query ? `${route}?${query}` : route;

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
              key={`${storeName}:${initialConversationId ?? 'default'}:${initialInquiryProductId ?? 'default'}`}
              storeName={storeName}
              getOrCreateConversation={getOrCreateClientGeneralConversation}
              sendConversationMessage={sendClientGeneralConversationMessage}
              getClientConversations={getClientConversations}
              sendInquiryMessage={sendClientInquiryMessage}
              getClientInquiryInstantChatReplyEnabled={
                getClientInquiryInstantChatReplyEnabled
              }
              getClientInquiryBotQuestions={getClientInquiryBotQuestions}
              sendClientInquiryBotReply={sendClientInquiryBotReply}
              sendClientInquiryGeminiReply={sendClientInquiryGeminiReply}
              restartClientInquiryBot={restartClientInquiryBot}
              initialConversationId={initialConversationId}
              initialInquiry={initialInquiry}
            />
          </Suspense>
        </div>
      </main>
    </>
  );
}

export const instant = false;
