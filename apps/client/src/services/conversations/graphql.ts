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
  supportTicket {
    id
    code
    subject
    status
    productName
  }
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
