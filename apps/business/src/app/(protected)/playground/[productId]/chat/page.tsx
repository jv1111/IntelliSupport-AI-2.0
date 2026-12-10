'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2 } from 'lucide-react';

import {
  Button,
  Card,
  ChatBox,
  formatChatTime,
  type ChatMessage,
} from '@intellisupport/ui';

import { BusinessHeader } from '@/components/shared/business-header';
import {
  getPlaygroundQuickReplies,
  playgroundChatMessages,
} from '@/sample/playground-chat';
import { getBusinessProduct } from '@/sample/products';

export default function PlaygroundChatPage() {
  const params = useParams<{ productId: string }>();
  const router = useRouter();

  const product = getBusinessProduct(params.productId);

  const [messages, setMessages] = useState<ChatMessage[]>(
    playgroundChatMessages,
  );

  const handleBack = () => {
    router.push('/playground');
  };

  const handleSendMessage = (text: string) => {
    setMessages((current) => [
      ...current,
      { author: 'customer', text, time: formatChatTime() },
    ]);
  };

  const quickReplies = getPlaygroundQuickReplies(params.productId);

  const quickQuestions = quickReplies
    .filter(
      (reply) =>
        !messages.some(
          (message) =>
            message.author === 'customer' && message.text === reply.question,
        ),
    )
    .map(({ id, question }) => ({ id, label: question }));

  const handleQuickQuestionSelect = (id: string) => {
    const reply = quickReplies.find((item) => item.id === id);
    if (!reply) return;

    const time = formatChatTime();

    setMessages((current) => [
      ...current,
      { author: 'customer', text: reply.question, time },
      { author: 'contact', text: reply.answer, time },
    ]);
  };

  if (!product) {
    return (
      <div className="flex h-full flex-col bg-surface-subtle">
        <BusinessHeader
          breadcrumbs={[
            { label: 'Playground', href: '/playground' },
            { label: 'Chat', current: true, emphasized: true },
          ]}
        />

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-10">
          <Card
            variant="panel"
            className="w-full max-w-lg px-6 py-10 text-center"
          >
            <h1 className="text-lg font-semibold text-text-primary">
              Product Not Found
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              The requested product or service could not be found.
            </p>

            <Button
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={handleBack}
            >
              Back to Playground
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <BusinessHeader
        breadcrumbs={[
          { label: 'Playground', href: '/playground' },
          { label: 'Chat', emphasized: true },
          {
            label: product.title,
            current: true,
            emphasized: true,
            truncate: true,
          },
        ]}
      />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={handleBack}
        >
          Back to Playground
        </Button>
      </div>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-6">
        <Card
          variant="compact"
          className="mx-auto flex w-full max-w-4xl flex-1 flex-col overflow-hidden"
        >
          <ChatBox
            ariaLabel={`Inquiry about ${product.title}`}
            title={product.title}
            subtitle={`${product.organization} · ${product.category}`}
            badgeLabel="Inquiry"
            icon={<Building2 size={19} aria-hidden="true" />}
            notice={`Inquiry about ${product.title}`}
            messages={messages}
            placeholder="Type your message to the specialist..."
            className="min-h-128 flex-1"
            quickQuestions={quickQuestions}
            onQuickQuestionSelect={handleQuickQuestionSelect}
            onSendMessage={handleSendMessage}
          />
        </Card>
      </main>
    </div>
  );
}
