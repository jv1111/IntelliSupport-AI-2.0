'use client';

import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import {
  InstantChatReplyFollowUpForm,
  MAX_FOLLOW_UPS,
} from '@/components/bot-manager/instant-chat-reply-follow-up-form';
import { InstantChatReplyParentMessage } from '@/components/bot-manager/instant-chat-reply-parent-message';
import { getInstantChatReplyFollowUpEditor } from '@/sample/bot-manager';

export default function EditInstantChatReplyFollowUpsPage() {
  const params = useParams<{ messageId: string }>();
  const router = useRouter();

  const editor = getInstantChatReplyFollowUpEditor(params.messageId);

  const handleCancel = () => {
    router.push('/bot-manager/new');
  };

  const handleSubmit = () => {};

  const handleAddNestedFollowUps = () => {};

  if (!editor) {
    return (
      <div className="flex h-full flex-col bg-surface-subtle">
        <BotManagerHeader variant="follow-ups" />

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-10">
          <Card
            variant="panel"
            className="w-full max-w-lg px-6 py-10 text-center"
          >
            <h1 className="text-lg font-semibold text-text-primary">
              Message Not Found
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              The requested message could not be found.
            </p>

            <Button
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={handleCancel}
            >
              Back to New Instant Reply
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <BotManagerHeader
        variant="follow-ups"
        productName={editor.productName}
        messageNumber={editor.messageNumber}
      />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={handleCancel}
        >
          Back to New Instant Reply
        </Button>
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Edit Follow-up Messages
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Configure nested follow-up options for: &ldquo;{editor.question}
              &rdquo;
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <h2 className="mb-4 text-sm font-semibold text-text-primary">
              Parent Message &amp; Answer sent first
            </h2>

            <InstantChatReplyParentMessage
              question={editor.question}
              answer={editor.answer}
            />
          </Card>

          <section aria-labelledby="follow-up-level-title">
            <h2
              id="follow-up-level-title"
              className="mb-3 text-sm font-semibold text-text-primary"
            >
              Follow-up Level 1 - {MAX_FOLLOW_UPS} Follow-ups Max
            </h2>

            <Card variant="panel" className="p-5 md:p-6">
              <InstantChatReplyFollowUpForm
                productName={editor.productName}
                initialFollowUps={editor.followUps}
                onCancel={handleCancel}
                onSubmit={handleSubmit}
                onAddNestedFollowUps={handleAddNestedFollowUps}
              />
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}
