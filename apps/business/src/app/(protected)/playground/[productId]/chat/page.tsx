'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, RotateCcw } from 'lucide-react';

import {
  Button,
  Card,
  ChatBox,
  ErrorMessage,
  ChatMessageInput,
  formatChatTime,
  useAutoScroll,
  type ChatMessage,
} from '@intellisupport/ui';

import { BusinessHeader } from '@/components/shared/business-header';
import {
  deletePlaygroundConversation,
  getPlaygroundProductContext,
  sendPlaygroundCustomerMessage,
  sendPlaygroundGeminiMessage,
  sendPlaygroundMessage,
} from '@/services/playground/playground-actions';
import type {
  PlaygroundProductContext,
  SendPlaygroundMessageInput,
} from '@/services/playground/types';

type PlaygroundQuickOption = {
  id: string;
  label: string;
  type: 'message' | 'followUp';
};

const FALLBACK_GEMINI_RESPONSE =
  "AI failed to generate a message. We'll connect you to our agent shortly.";

export default function PlaygroundChatPage() {
  const { productId } = useParams<{ productId: string }>();

  return (
    <PlaygroundChat
      key={productId}
      productId={productId}
      onDeleteConversation={deletePlaygroundConversation}
      onGetProductContext={getPlaygroundProductContext}
      onSendBotManagerMessage={sendPlaygroundMessage}
      onSendCustomerMessage={sendPlaygroundCustomerMessage}
      onSendGeminiMessage={sendPlaygroundGeminiMessage}
    />
  );
}

type PlaygroundChatProps = {
  productId: string;
  onDeleteConversation: typeof deletePlaygroundConversation;
  onGetProductContext: typeof getPlaygroundProductContext;
  onSendBotManagerMessage: typeof sendPlaygroundMessage;
  onSendCustomerMessage: typeof sendPlaygroundCustomerMessage;
  onSendGeminiMessage: typeof sendPlaygroundGeminiMessage;
};

function PlaygroundChat({
  productId,
  onDeleteConversation,
  onGetProductContext,
  onSendBotManagerMessage,
  onSendCustomerMessage,
  onSendGeminiMessage,
}: PlaygroundChatProps) {
  const router = useRouter();

  const [productContext, setProductContext] =
    useState<PlaygroundProductContext | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [quickOptions, setQuickOptions] = useState<PlaygroundQuickOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [error, setError] = useState('');
  const [interactionError, setInteractionError] = useState('');

  const messagesRef = useAutoScroll<HTMLDivElement>(messages);

  const isBusy = isSending || isRestarting;

  const applyProductContext = useCallback(
    (context: PlaygroundProductContext) => {
      setProductContext(context);
      setConversationId(context.conversation.id);
      setMessages(
        (context.conversation.messages ?? []).map((message) => ({
          author: message.senderType === 'CUSTOMER' ? 'customer' : 'contact',
          senderLabel:
            message.senderType === 'CUSTOMER'
              ? 'You'
              : message.senderType === 'BOT'
                ? 'AI Assistant'
                : message.senderType === 'AGENT'
                  ? 'Support Agent'
                  : 'System',
          text: message.content,
          time: new Date(message.createdAt).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          }),
          ...(message.senderType === 'CUSTOMER'
            ? { status: 'SENT' as const }
            : {}),
        })),
      );
      setQuickOptions(
        context.botMessages.map(({ id, question, type }) => ({
          id,
          label: question,
          type,
        })),
      );
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;

    onGetProductContext(productId)
      .then((context) => {
        if (cancelled) return;

        applyProductContext(context);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load the product. Please try again.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyProductContext, onGetProductContext, productId]);

  const handleBack = () => {
    router.push('/playground');
  };

  const handleRestart = async () => {
    if (isBusy) return;

    setInteractionError('');
    setIsRestarting(true);

    try {
      await onDeleteConversation(productId);

      const context = await onGetProductContext(productId);

      applyProductContext(context);
    } catch (restartError: unknown) {
      setInteractionError(
        restartError instanceof Error
          ? restartError.message
          : 'Unable to restart the conversation. Please try again.',
      );
    } finally {
      setIsRestarting(false);
    }
  };

  const handleQuickQuestionSelect = async (id: string) => {
    const option = quickOptions.find((item) => item.id === id);

    if (!option || isSending) return;

    setInteractionError('');
    setIsSending(true);

    const input: SendPlaygroundMessageInput = {
      productId,
      source: 'BOT_MANAGER',
      ...(conversationId ? { conversationId } : {}),
      ...(option.type === 'message'
        ? { messageId: option.id }
        : { followUpId: option.id }),
    };

    try {
      const response = await onSendBotManagerMessage(input);
      const time = formatChatTime();

      setConversationId(response.conversationId);

      setMessages((current) => [
        ...current,
        {
          author: 'customer',
          senderLabel: 'You',
          text: response.question || option.label,
          time,
          status: 'SENT',
        },
        {
          author: 'contact',
          senderLabel: 'AI Assistant',
          text: response.answer,
          time: formatChatTime(),
        },
      ]);

      setQuickOptions(
        response.nextFollowUps.map(({ id: followUpId, prompt }) => ({
          id: followUpId,
          label: prompt,
          type: 'followUp',
        })),
      );
    } catch (sendError: unknown) {
      setInteractionError(
        sendError instanceof Error
          ? sendError.message
          : 'Unable to retrieve a response. Please try again.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSendMessage = async (text: string): Promise<boolean> => {
    const content = text.trim();

    if (!content || !conversationId || isSending) return false;

    setInteractionError('');
    setIsSending(true);

    const optimisticMessage: ChatMessage = {
      author: 'customer',
      senderLabel: 'You',
      text: content,
      time: formatChatTime(),
      status: 'SENDING',
    };

    setMessages((current) => [...current, optimisticMessage]);

    try {
      const savedConversationId = await onSendCustomerMessage({
        productId,
        conversationId,
        content,
      });

      setConversationId(savedConversationId);
      setQuickOptions([]);

      setMessages((current) =>
        current.map((message) =>
          message === optimisticMessage
            ? { ...message, status: 'SENT' }
            : message,
        ),
      );
    } catch (sendError: unknown) {
      setMessages((current) =>
        current.map((message) =>
          message === optimisticMessage
            ? { ...message, status: 'FAILED' }
            : message,
        ),
      );

      setInteractionError(
        sendError instanceof Error
          ? sendError.message
          : 'Unable to send message. Please try again.',
      );

      setIsSending(false);
      return false;
    }

    try {
      const geminiRequest = onSendGeminiMessage({
        productId,
        conversationId,
        content,
      });

      const pendingReplyMessage: ChatMessage = {
        author: 'contact',
        senderLabel: 'AI Assistant',
        text: '',
        time: formatChatTime(),
        loading: true,
      };

      setMessages((current) => [...current, pendingReplyMessage]);

      const response = await geminiRequest;

      const generationFailed = response === FALLBACK_GEMINI_RESPONSE;

      setMessages((current) =>
        current.map((message) =>
          message.loading
            ? {
                ...message,
                text: response,
                loading: false,
                status: generationFailed ? 'FAILED' : undefined,
              }
            : message,
        ),
      );

      if (generationFailed) {
        setInteractionError(
          'Gemini could not generate a response. The fallback response was saved.',
        );
      }

      return true;
    } catch (sendError: unknown) {
      setMessages((current) =>
        current.map((message) =>
          message.loading
            ? {
                ...message,
                text: 'Unable to generate a response. Please try again.',
                loading: false,
                status: 'FAILED',
              }
            : message,
        ),
      );

      setInteractionError(
        sendError instanceof Error
          ? sendError.message
          : 'The message was sent, but Gemini could not generate a response.',
      );

      return true;
    } finally {
      setIsSending(false);
    }
  };

  const product = productContext?.product;

  const quickQuestions = quickOptions.map(({ id, label }) => ({
    id,
    label,
  }));

  if (isLoading || (!product && !error)) {
    return (
      <div className="flex h-full flex-col bg-surface-subtle">
        <BusinessHeader
          breadcrumbs={[
            { label: 'Playground', href: '/playground' },
            { label: 'Chat', current: true, emphasized: true },
          ]}
        />

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-10">
          <p className="text-sm text-text-secondary">Loading playground...</p>
        </main>
      </div>
    );
  }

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
              Unable to Load Product
            </h1>

            <ErrorMessage message={error} variant="inline" className="mt-2" />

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
            label: product.name,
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
            ariaLabel={`Inquiry about ${product.name}`}
            title={product.name}
            subtitle={`${product.organization || 'Your store'} · Product`}
            badgeLabel="Inquiry"
            icon={<Building2 size={19} aria-hidden="true" />}
            notice={`Inquiry about ${product.name}`}
            headerAction={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw size={14} />}
                disabled={isBusy}
                onClick={handleRestart}
              >
                Restart
              </Button>
            }
            messages={messages}
            messagesRef={messagesRef}
            className="min-h-128 flex-1"
            quickQuestions={isBusy ? [] : quickQuestions}
            onQuickQuestionSelect={handleQuickQuestionSelect}
            footer={
              <div>
                <ChatMessageInput
                  disabled={isBusy}
                  onSendMessage={handleSendMessage}
                />
                {(interactionError ||
                  (!isBusy && quickQuestions.length === 0)) && (
                  <div className="px-4 pb-3 text-center text-xs text-text-secondary sm:px-5">
                    {interactionError ? (
                      <ErrorMessage
                        message={interactionError}
                        variant="inline"
                      />
                    ) : (
                      <p>No more suggested questions are available.</p>
                    )}
                  </div>
                )}
              </div>
            }
          />
        </Card>
      </main>
    </div>
  );
}
