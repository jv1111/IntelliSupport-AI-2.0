'use client';

import { ConfirmationModal } from '@intellisupport/ui';

import { ConversationHistoryPreview } from '@/components/support-tickets/conversation-history-preview';
import { ConversationPicker } from '@/components/support-tickets/conversation-picker';
import type { BusinessConversation } from '@/hooks/use-business-conversations';

interface CreateTicketFromConversationModalProps {
  open: boolean;
  conversations: readonly BusinessConversation[];
  selectedConversation?: BusinessConversation;
  isLoading: boolean;
  errorMessage: string | null;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function CreateTicketFromConversationModal({
  open,
  conversations,
  selectedConversation,
  isLoading,
  errorMessage,
  search,
  onSearchChange,
  onSelectConversation,
  onConfirm,
  onClose,
}: CreateTicketFromConversationModalProps) {
  return (
    <ConfirmationModal
      open={open}
      layout="wide"
      title="Create Ticket from Conversation"
      description="Select a conversation without a ticket to create a support ticket from."
      confirmLabel={isLoading ? 'Creating...' : 'Create Ticket'}
      isLoading={isLoading}
      errorMessage={errorMessage}
      confirmDisabled={!selectedConversation || isLoading}
      footerStart={
        selectedConversation ? (
          <>
            Selected conversation:{' '}
            <span className="font-semibold text-text-primary">
              {selectedConversation.title}
            </span>
          </>
        ) : (
          'No conversation selected'
        )
      }
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <div className="grid md:h-[min(32rem,60vh)] md:grid-cols-[minmax(17rem,0.95fr)_minmax(0,1.9fr)] md:grid-rows-1">
        <ConversationPicker
          conversations={conversations}
          selectedId={selectedConversation?.id}
          search={search}
          onSearchChange={onSearchChange}
          onSelectConversation={onSelectConversation}
        />

        <ConversationHistoryPreview conversation={selectedConversation} />
      </div>
    </ConfirmationModal>
  );
}
