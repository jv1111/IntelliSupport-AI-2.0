'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import {
  InstantChatReplyFollowUpForm,
  MAX_FOLLOW_UPS,
} from '@/components/bot-manager/instant-chat-reply-follow-up-form';
import { InstantChatReplyParentMessage } from '@/components/bot-manager/instant-chat-reply-parent-message';
import type { updateBusinessBotReplyConfiguration } from '@/services/bot-manager/bot-manager-actions';
import type {
  BusinessBotReplyConfiguration,
  BusinessBotReplyConfigurationUpdateInput,
  BusinessBotReplyFollowUp,
  BusinessBotReplyMessage,
} from '@/services/bot-manager/types';
import type { InstantChatReplyFollowUp } from '@/sample/bot-manager';

interface InstantChatReplyFollowUpEditorPageProps {
  configuration: BusinessBotReplyConfiguration;
  message: BusinessBotReplyMessage;
  onUpdateConfiguration: (
    input: BusinessBotReplyConfigurationUpdateInput,
  ) => ReturnType<typeof updateBusinessBotReplyConfiguration>;
}

function toFollowUpInput(followUps: readonly BusinessBotReplyFollowUp[]) {
  return followUps.map((followUp) => ({
    ...(!followUp.id.startsWith('follow-up-') ? { id: followUp.id } : {}),
    prompt: followUp.prompt,
    answer: followUp.answer,
    nestedFollowUps: followUp.nestedFollowUps.map((nested) => ({
      ...(!nested.id.startsWith('nested-follow-up-') ? { id: nested.id } : {}),
      prompt: nested.prompt,
      answer: nested.answer,
      nestedFollowUps: [],
    })),
  }));
}

export function InstantChatReplyFollowUpEditorPage({
  configuration,
  message,
  onUpdateConfiguration,
}: InstantChatReplyFollowUpEditorPageProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const returnToConfiguration = () => {
    router.push(
      `/bot-manager/editor?configurationId=${encodeURIComponent(configuration.id)}`,
    );
  };

  const handleSubmit = async (values: {
    followUps: InstantChatReplyFollowUp[];
  }) => {
    setError('');
    setIsSubmitting(true);

    try {
      const messages = (configuration.messages ?? []).map((item) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        followUps: toFollowUpInput(
          item.id === message.id ? values.followUps : item.followUps,
        ),
      }));

      const result = await onUpdateConfiguration({ messages });

      if (!result.success) {
        setError(result.message);
        return;
      }

      returnToConfiguration();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to save the follow-up messages.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <BotManagerHeader
        variant="follow-ups"
        productName={message.productName ?? configuration.product.name}
        messageNumber={message.messageNumber ?? message.position + 1}
      />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={returnToConfiguration}
        >
          Back to Instant Chat Reply
        </Button>
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Edit Follow-up Messages
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Configure nested follow-up options for: &ldquo;{message.question}
              &rdquo;
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <h2 className="mb-4 text-sm font-semibold text-text-primary">
              Parent Message &amp; Answer sent first
            </h2>
            <InstantChatReplyParentMessage
              question={message.question}
              answer={message.answer}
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
                productName={configuration.product.name}
                initialFollowUps={message.followUps}
                onCancel={returnToConfiguration}
                onSubmit={handleSubmit}
              />

              {error && (
                <p
                  role="alert"
                  className="mt-4 text-sm text-feedback-danger-strong"
                >
                  {error}
                </p>
              )}

              {isSubmitting && (
                <p className="mt-3 text-xs text-text-muted">Saving...</p>
              )}
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}
