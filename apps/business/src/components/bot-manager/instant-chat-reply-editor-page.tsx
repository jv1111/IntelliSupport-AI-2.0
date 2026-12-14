'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import {
  InstantChatReplyForm,
  type InstantChatReplyFormValues,
} from '@/components/bot-manager/instant-chat-reply-form';
import type {
  createBusinessBotReplyConfiguration,
  updateBusinessBotReplyConfiguration,
} from '@/services/bot-manager/bot-manager-actions';
import type { BusinessBotReplyConfiguration } from '@/services/bot-manager/types';
import type { BusinessProduct } from '@/services/products/types';

interface InstantChatReplyEditorPageProps {
  products: BusinessProduct[];
  configurations: BusinessBotReplyConfiguration[];
  configuration?: BusinessBotReplyConfiguration | null;
  onCreateConfiguration: typeof createBusinessBotReplyConfiguration;
  onUpdateConfiguration: typeof updateBusinessBotReplyConfiguration;
}

function isTemporaryId(id?: string) {
  return Boolean(
    id &&
    (id.startsWith('message-') ||
      id.startsWith('follow-up-') ||
      id.startsWith('nested-follow-up-')),
  );
}

export function InstantChatReplyEditorPage({
  products,
  configurations,
  configuration,
  onCreateConfiguration,
  onUpdateConfiguration,
}: InstantChatReplyEditorPageProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableProducts = products.filter(
    (product) =>
      !configurations.some(
        (item) =>
          item.product.id === product.id && item.id !== configuration?.id,
      ),
  );

  const productOptions = availableProducts.map((product) => ({
    value: product.id,
    label: product.name,
  }));

  const initialValues: InstantChatReplyFormValues | undefined = configuration
    ? {
        productId: configuration.product.id,
        messages: (configuration.messages ?? []).map((message) => ({
          id: message.id,
          question: message.question,
          answer: message.answer,
          followUps: message.followUps,
        })),
      }
    : undefined;

  const saveConfiguration = async (values: InstantChatReplyFormValues) => {
    const input = {
      productId: values.productId,
      messages: values.messages.map((message) => ({
        ...(message.id && !isTemporaryId(message.id) ? { id: message.id } : {}),
        question: message.question,
        answer: message.answer,
        followUps: (message.followUps ?? []).map((followUp) => ({
          ...(followUp.id && !isTemporaryId(followUp.id)
            ? { id: followUp.id }
            : {}),
          prompt: followUp.prompt,
          answer: followUp.answer,
          nestedFollowUps: followUp.nestedFollowUps.map((nested) => ({
            ...(nested.id && !isTemporaryId(nested.id)
              ? { id: nested.id }
              : {}),
            prompt: nested.prompt,
            answer: nested.answer,
            nestedFollowUps: [],
          })),
        })),
      })),
    };

    return configuration
      ? onUpdateConfiguration(configuration.id, input)
      : onCreateConfiguration(input);
  };

  const handleSubmit = async (values: InstantChatReplyFormValues) => {
    setError('');
    setIsSubmitting(true);

    try {
      const result = await saveConfiguration(values);

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.replace('/bot-manager');
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to save the reply.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditFollowUps = async (
    messageId: string,
    values: InstantChatReplyFormValues,
  ) => {
    setError('');
    setIsSubmitting(true);

    try {
      const result = await saveConfiguration(values);

      if (!result.success) {
        setError(result.message);
        return;
      }

      const messageIndex = values.messages.findIndex(
        (message) => message.id === messageId,
      );
      const savedMessage = result.configuration.messages?.[messageIndex];

      if (!savedMessage) {
        setError('Unable to load the saved message.');
        return;
      }

      router.push(
        `/bot-manager/editor/follow-ups/${encodeURIComponent(savedMessage.id)}`,
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to save the reply.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => router.push('/bot-manager');

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <BotManagerHeader variant="editor" />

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
        <section className="mx-auto w-full max-w-4xl">
          <div className="mb-5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              {configuration
                ? 'Edit Instant Chat Reply'
                : 'Add Instant Chat Reply'}
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Select a product and configure up to 3 automatic messages, each
              with up to 3 nested follow-up replies.
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            {productOptions.length === 0 && !configuration ? (
              <p className="text-sm text-text-secondary">
                No available products. Add a product before configuring an
                instant chat reply.
              </p>
            ) : (
              <InstantChatReplyForm
                key={`${configuration?.id ?? 'new'}-${configuration?.updatedAt ?? ''}`}
                productOptions={productOptions}
                initialValues={initialValues}
                onCancel={handleCancel}
                onSubmit={handleSubmit}
                onEditFollowUps={handleEditFollowUps}
              />
            )}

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
      </main>
    </div>
  );
}
