'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import { InstantChatReplyForm } from '@/components/bot-manager/instant-chat-reply-form';

export default function CreateInstantChatReplyPage() {
  const router = useRouter();

  const handleCancel = () => {
    router.push('/bot-manager');
  };

  const handleSubmit = () => {};

  const handleEditFollowUps = (messageId: string) => {
    router.push(`/bot-manager/new/follow-ups/${messageId}`);
  };

  return (
    <div className="flex min-h-full flex-col bg-surface-subtle">
      <BotManagerHeader variant="create" />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={handleCancel}
        >
          Back to Bot Manager
        </Button>
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <section
          aria-labelledby="instant-chat-reply-form-title"
          className="mx-auto w-full max-w-4xl"
        >
          <div className="mb-5">
            <h1
              id="instant-chat-reply-form-title"
              className="text-2xl font-bold tracking-tight text-text-primary"
            >
              Add Instant Chat Reply
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Select a product and configure up to 3 automatic messages, each
              with up to 3 nested follow-up replies.
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <InstantChatReplyForm
              onCancel={handleCancel}
              onSubmit={handleSubmit}
              onEditFollowUps={handleEditFollowUps}
            />
          </Card>
        </section>
      </main>
    </div>
  );
}
