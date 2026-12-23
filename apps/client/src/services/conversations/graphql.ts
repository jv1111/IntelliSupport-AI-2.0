export const generalChatConversationFields = `
  id
  productId
  status
  subject
  customerName
  customerEmail
  customerExternalId
  createdAt
  updatedAt
  lastMessageAt
  messages {
    id
    conversationId
    senderType
    messageType
    content
    createdAt
  }
`;
