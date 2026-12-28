'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { formatChatTime } from '@intellisupport/ui';

import type {
  ClientInquiryBotQuestion,
  ConversationRecord,
  ConversationTicketRecord,
  ConversationMessageRecord,
} from '@/services/conversations/types';
import { useConversationSocket } from '@/hooks/use-conversation-socket';
import type { ConversationSocketEvent } from '@/services/conversations/conversation-socket';
import type {
  ClientConversationActions,
  ClientInquiryContext,
  Conversation,
  ConversationMessage,
  TicketStatus,
} from '@/components/conversations/conversation-types';

interface ClientInquiryQuickQuestionsState {
  requestKey: string;
  questions: ClientInquiryBotQuestion[];
}

const TICKET_STATUS_LABELS: Record<
  ConversationTicketRecord['status'],
  TicketStatus
> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

function getClientInquiryQuestionsRequestKey(
  productId: string,
  conversationId: string,
  lastMessageId?: string,
): string {
  return JSON.stringify([productId, conversationId, lastMessageId ?? null]);
}

interface UseClientConversationsOptions extends ClientConversationActions {
  storeName: string;
  selectedStoreName: string;
  initialConversationId?: string;
  initialInquiry?: ClientInquiryContext;
}

function toClientMessage(
  message: Pick<
    ConversationMessageRecord,
    'id' | 'senderType' | 'isAutoReply' | 'content' | 'createdAt'
  >,
): ConversationMessage {
  return {
    id: message.id,
    author: message.senderType === 'CUSTOMER' ? 'customer' : 'contact',
    senderLabel:
      message.senderType === 'CUSTOMER'
        ? 'You'
        : message.senderType === 'AGENT'
          ? 'Support Agent'
          : message.senderType === 'BOT'
            ? message.isAutoReply
              ? 'Auto-reply'
              : 'AI'
            : 'System',
    tone:
      message.senderType === 'BOT'
        ? message.isAutoReply
          ? 'auto-reply'
          : 'ai'
        : undefined,
    text: message.content,
    time: formatChatTime(new Date(message.createdAt)),
  };
}

function toClientConversation(
  conversation: ConversationRecord,
  storeName: string,
): Conversation {
  const messages = conversation.messages.map(toClientMessage);
  const latestMessage = messages.at(-1);
  const ticket = conversation.supportTicket;
  const isInquiry = !ticket && Boolean(conversation.productId);

  return {
    id: conversation.id,
    kind: ticket ? 'ticket' : isInquiry ? 'inquiry' : 'direct-message',
    productId: conversation.productId ?? undefined,
    badgeLabel: ticket ? 'Ticket' : isInquiry ? 'Inquiry' : 'General Chat',
    title:
      ticket?.subject ??
      (isInquiry ? (conversation.subject ?? 'Product Inquiry') : ''),
    organization: storeName,
    relatedItem: ticket?.productName ?? undefined,
    subtitle: ticket
      ? (ticket.productName ?? 'Support ticket')
      : isInquiry
        ? 'Product inquiry'
        : '',
    preview: latestMessage?.text ?? '',
    updatedAt: latestMessage?.time ?? '',
    ticketId: ticket?.code,
    ticketStatus: ticket ? TICKET_STATUS_LABELS[ticket.status] : undefined,
    messages,
  };
}

function createTemporaryInquiry(
  inquiry: ClientInquiryContext,
  storeName: string,
): Conversation {
  return {
    id: `temporary-inquiry:${inquiry.productId}`,
    kind: 'inquiry',
    productId: inquiry.productId,
    badgeLabel: 'Inquiry',
    title: inquiry.productName,
    organization: storeName,
    subtitle: 'Product inquiry',
    preview: '',
    updatedAt: '',
    messages: [],
  };
}

export function useClientConversations({
  storeName,
  selectedStoreName,
  initialConversationId,
  getOrCreateConversation,
  getClientConversations,
  sendConversationMessage,
  sendInquiryMessage,
  getClientInquiryInstantChatReplyEnabled,
  getClientInquiryBotQuestions,
  sendClientInquiryBotReply,
  sendClientInquiryGeminiReply,
  restartClientInquiryBot,
  initialInquiry,
}: UseClientConversationsOptions) {
  const inquiryProductId = initialInquiry?.productId;

  const [conversations, setConversations] = useState<Conversation[]>(() =>
    initialInquiry
      ? [createTemporaryInquiry(initialInquiry, selectedStoreName)]
      : [],
  );
  const [selectedConversationId, setSelectedConversationId] = useState(
    initialConversationId ??
      (initialInquiry
        ? `temporary-inquiry:${initialInquiry.productId}`
        : 'general-chat'),
  );

  const [quickQuestionsState, setQuickQuestionsState] =
    useState<ClientInquiryQuickQuestionsState | null>(null);
  const [instantChatReplyState, setInstantChatReplyState] = useState<{
    productId: string;
    enabled: boolean;
  } | null>(null);
  const [isSendingBotReply, setIsSendingBotReply] = useState(false);
  const [restartingConversationId, setRestartingConversationId] = useState<
    string | null
  >(null);

  const selectedInquiry = conversations.find(
    (conversation) => conversation.id === selectedConversationId,
  );
  const selectedInquiryProductId =
    selectedInquiry?.kind === 'inquiry' ? selectedInquiry.productId : undefined;
  const instantChatReplyEnabledForSelectedInquiry =
    selectedInquiryProductId !== undefined &&
    instantChatReplyState?.productId === selectedInquiryProductId &&
    instantChatReplyState.enabled;

  const selectedInquiryConversationId =
    selectedInquiry?.kind === 'inquiry' &&
    !selectedInquiry.id.startsWith('temporary-inquiry:')
      ? selectedInquiry.id
      : undefined;
  const selectedInquiryLastMessageId =
    selectedInquiry?.kind === 'inquiry'
      ? selectedInquiry.messages.at(-1)?.id
      : undefined;

  const hasRestartableReply = Boolean(
    selectedInquiry?.messages.some(
      (message) => message.tone === 'auto-reply',
    ) && !selectedInquiry.messages.some((message) => message.loading),
  );

  const quickQuestionsRequestKey =
    selectedInquiryProductId && selectedInquiry
      ? getClientInquiryQuestionsRequestKey(
          selectedInquiryProductId,
          selectedInquiry.id,
          selectedInquiryLastMessageId,
        )
      : null;

  const quickQuestions = useMemo(
    () =>
      quickQuestionsRequestKey &&
      quickQuestionsState?.requestKey === quickQuestionsRequestKey
        ? quickQuestionsState.questions
        : [],
    [quickQuestionsRequestKey, quickQuestionsState],
  );

  const isLoadingQuickQuestions = Boolean(
    quickQuestionsRequestKey &&
    quickQuestionsState?.requestKey !== quickQuestionsRequestKey,
  );

  useEffect(() => {
    if (!selectedInquiryProductId) {
      return;
    }

    let active = true;

    void getClientInquiryInstantChatReplyEnabled(selectedInquiryProductId)
      .then((enabled) => {
        if (active) {
          setInstantChatReplyState({
            productId: selectedInquiryProductId,
            enabled,
          });
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load instant chat reply settings.', error);

        if (active) {
          setInstantChatReplyState({
            productId: selectedInquiryProductId,
            enabled: false,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [getClientInquiryInstantChatReplyEnabled, selectedInquiryProductId]);

  const hasConnectedRef = useRef(false);

  const selectConversation = useCallback((conversationId: string) => {
    setSelectedConversationId(conversationId);
  }, []);

  useEffect(() => {
    if (
      !selectedInquiryProductId ||
      !quickQuestionsRequestKey ||
      quickQuestionsState?.requestKey === quickQuestionsRequestKey
    ) {
      return;
    }

    let active = true;

    void getClientInquiryBotQuestions(
      selectedInquiryProductId,
      selectedInquiryConversationId,
    )
      .then((questions) => {
        if (active) {
          setQuickQuestionsState({
            requestKey: quickQuestionsRequestKey,
            questions,
          });
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load Bot Manager questions.', error);

        if (active) {
          setQuickQuestionsState({
            requestKey: quickQuestionsRequestKey,
            questions: [],
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    getClientInquiryBotQuestions,
    quickQuestionsRequestKey,
    quickQuestionsState?.requestKey,
    selectedInquiryConversationId,
    selectedInquiryProductId,
  ]);

  const applyConversation = useCallback(
    (data: ConversationRecord, excludedMessageId?: string) => {
      setConversations((current) => {
        const existing = current.find(
          (conversation) => conversation.id === data.id,
        );
        const conversation = toClientConversation(data, selectedStoreName);
        const messages = [...conversation.messages];
        const knownIds = new Set(messages.map((message) => message.id));

        existing?.messages.forEach((message) => {
          if (message.id !== excludedMessageId && !knownIds.has(message.id)) {
            messages.push(message);
            knownIds.add(message.id);
          }
        });

        const mergedConversation = {
          ...conversation,
          messages,
          preview: messages.at(-1)?.text ?? '',
          updatedAt: messages.at(-1)?.time ?? '',
        };

        const temporaryInquiryId = data.productId
          ? `temporary-inquiry:${data.productId}`
          : null;

        return [
          mergedConversation,
          ...current.filter(
            (item) => item.id !== data.id && item.id !== temporaryInquiryId,
          ),
        ];
      });

      setSelectedConversationId((current) =>
        current === 'general-chat' ||
        current ===
          (data.productId ? `temporary-inquiry:${data.productId}` : null)
          ? data.id
          : current,
      );
    },
    [selectedStoreName],
  );

  const refreshConversation = useCallback(async () => {
    if (!inquiryProductId) {
      const generalConversation = await getOrCreateConversation(storeName);
      applyConversation(generalConversation);
    }

    const data = await getClientConversations(storeName);
    data.forEach((conversation) => applyConversation(conversation));
  }, [
    applyConversation,
    getClientConversations,
    getOrCreateConversation,
    inquiryProductId,
    storeName,
  ]);

  const handleMessage = useCallback((event: ConversationSocketEvent) => {
    const message = toClientMessage(event.message);

    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== event.conversationId) {
          return conversation;
        }

        if (conversation.messages.some((item) => item.id === message.id)) {
          return conversation;
        }

        return {
          ...conversation,
          preview: message.text,
          updatedAt: message.time,
          messages: [...conversation.messages, message],
        };
      }),
    );
  }, []);

  const handleSocketConnect = useCallback(() => {
    if (!hasConnectedRef.current) {
      hasConnectedRef.current = true;
      return;
    }

    void refreshConversation().catch((error: unknown) => {
      console.error('Unable to refresh conversation history.', error);
    });
  }, [refreshConversation]);

  const connectSocket = useConversationSocket(
    handleMessage,
    handleSocketConnect,
  );

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        if (!inquiryProductId) {
          const generalConversation = await getOrCreateConversation(storeName);

          if (!mounted) return;

          applyConversation(generalConversation);
        }

        const data = await getClientConversations(storeName);

        if (!mounted) return;

        data.forEach((conversation) => applyConversation(conversation));

        connectSocket();
      } catch (error: unknown) {
        console.error('Unable to load conversations.', error);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [
    applyConversation,
    connectSocket,
    getClientConversations,
    getOrCreateConversation,
    inquiryProductId,
    storeName,
  ]);

  const sendMessage = useCallback(
    (conversationId: string, content: string) => {
      const conversation = conversations.find(
        (item) => item.id === conversationId,
      );

      if (
        !conversation ||
        (conversation.kind === 'ticket' &&
          conversation.ticketStatus === 'Closed')
      ) {
        return;
      }

      if (conversation.kind === 'ticket' && conversation.productId) {
        void sendInquiryMessage(
          conversation.productId,
          content,
          conversation.id,
        )
          .then(applyConversation)
          .catch((error: unknown) => {
            console.error('Unable to send ticket message.', error);
          });

        return;
      }

      if (conversation.kind === 'inquiry' && conversation.productId) {
        setQuickQuestionsState({
          requestKey: getClientInquiryQuestionsRequestKey(
            conversation.productId,
            conversation.id,
            conversation.messages.at(-1)?.id,
          ),
          questions: [],
        });

        const temporaryId = `temporary-inquiry:${conversation.productId}`;
        const isTemporary = conversationId === temporaryId;

        void sendInquiryMessage(
          conversation.productId,
          content,
          isTemporary ? undefined : conversation.id,
        )
          .then(async (savedConversation) => {
            applyConversation(savedConversation);

            const pendingMessageId = `gemini-pending:${savedConversation.id}:${Date.now()}`;
            const pendingReplyMessage: ConversationMessage = {
              id: pendingMessageId,
              author: 'contact',
              senderLabel: 'AI',
              tone: 'ai',
              text: '',
              time: formatChatTime(),
              loading: true,
            };

            setConversations((current) =>
              current.map((item) =>
                item.id === savedConversation.id
                  ? {
                      ...item,
                      messages: [...item.messages, pendingReplyMessage],
                    }
                  : item,
              ),
            );

            try {
              const updatedConversation = await sendClientInquiryGeminiReply(
                savedConversation.id,
                content,
              );

              applyConversation(updatedConversation, pendingMessageId);
            } catch (error) {
              setConversations((current) =>
                current.map((item) =>
                  item.id === savedConversation.id
                    ? {
                        ...item,
                        messages: item.messages.filter(
                          (message) => message.id !== pendingMessageId,
                        ),
                      }
                    : item,
                ),
              );

              throw error;
            }
          })
          .catch((error: unknown) => {
            console.error(
              'Unable to send Inquiry message or generate its AI reply.',
              error,
            );
          });

        return;
      }

      if (conversationId === 'general-chat') return;

      void sendConversationMessage(conversationId, content)
        .then(applyConversation)
        .catch((error: unknown) => {
          console.error('Unable to send General Chat message.', error);
        });
    },
    [
      applyConversation,
      conversations,
      sendClientInquiryGeminiReply,
      sendConversationMessage,
      sendInquiryMessage,
    ],
  );

  const sendBotQuestion = useCallback(
    (questionId: string) => {
      const conversation = conversations.find(
        (item) => item.id === selectedConversationId,
      );

      if (
        !conversation ||
        conversation.kind !== 'inquiry' ||
        !conversation.productId ||
        !quickQuestionsRequestKey ||
        isSendingBotReply
      ) {
        return;
      }

      const question = quickQuestions.find((item) => item.id === questionId);

      if (!question) {
        return;
      }

      const productId = conversation.productId;
      const conversationId = conversation.id.startsWith('temporary-inquiry:')
        ? undefined
        : conversation.id;
      const requestKey = quickQuestionsRequestKey;
      const previousQuestions = quickQuestions;

      setQuickQuestionsState({
        requestKey,
        questions: [],
      });
      setIsSendingBotReply(true);

      void sendClientInquiryBotReply(
        productId,
        question.id,
        question.type,
        conversationId,
      )
        .then((result) => {
          const nextRequestKey = getClientInquiryQuestionsRequestKey(
            productId,
            result.conversation.id,
            result.conversation.messages.at(-1)?.id,
          );

          applyConversation(result.conversation);

          setQuickQuestionsState({
            requestKey: nextRequestKey,
            questions: result.nextFollowUps,
          });
        })
        .catch((error: unknown) => {
          console.error('Unable to send Bot Manager reply.', error);

          setQuickQuestionsState({
            requestKey,
            questions: previousQuestions,
          });
        })
        .finally(() => {
          setIsSendingBotReply(false);
        });
    },
    [
      applyConversation,
      conversations,
      isSendingBotReply,
      quickQuestions,
      quickQuestionsRequestKey,
      selectedConversationId,
      sendClientInquiryBotReply,
    ],
  );

  const canRestartBot = Boolean(
    selectedInquiryConversationId &&
    instantChatReplyEnabledForSelectedInquiry &&
    hasRestartableReply &&
    !isLoadingQuickQuestions &&
    !isSendingBotReply,
  );

  const restartBot = useCallback(() => {
    if (
      !selectedInquiryProductId ||
      !selectedInquiryConversationId ||
      !quickQuestionsRequestKey ||
      isSendingBotReply
    ) {
      return;
    }

    const requestKey = quickQuestionsRequestKey;
    const previousQuestions = quickQuestions;

    setQuickQuestionsState({ requestKey, questions: [] });
    setIsSendingBotReply(true);
    setRestartingConversationId(selectedInquiryConversationId);

    void restartClientInquiryBot(
      selectedInquiryProductId,
      selectedInquiryConversationId,
    )
      .then((questions) => {
        setQuickQuestionsState({ requestKey, questions });
      })
      .catch((error: unknown) => {
        console.error('Unable to restart the auto-reply.', error);

        setQuickQuestionsState({ requestKey, questions: previousQuestions });
      })
      .finally(() => {
        setIsSendingBotReply(false);
        setRestartingConversationId(null);
      });
  }, [
    isSendingBotReply,
    quickQuestions,
    quickQuestionsRequestKey,
    restartClientInquiryBot,
    selectedInquiryConversationId,
    selectedInquiryProductId,
  ]);

  return {
    conversations,
    selectedConversationId,
    selectConversation,
    sendMessage,
    quickQuestions,
    isLoadingQuickQuestions,
    isSendingBotReply,
    sendBotQuestion,
    canRestartBot,
    restartingConversationId,
    restartBot,
  };
}
