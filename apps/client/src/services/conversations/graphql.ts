export const conversationFields = `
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
    isAutoReply
    messageType
    content
    createdAt
  }
`;
