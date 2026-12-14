export const botReplyConfigurationFields = `
  id
  product {
    id
    name
    organization
    imageUrl
  }
  messageCount
  createdAt
  updatedAt
`;

export const botReplyMessageFields = `
  id
  configurationId
  position
  question
  answer
  followUps {
    id
    prompt
    answer
    nestedFollowUps {
      id
      prompt
      answer
      nestedFollowUps {
        id
        prompt
        answer
      }
    }
  }
`;

export const botReplyConfigurationWithMessagesFields = `
  ${botReplyConfigurationFields}
  messages {
    ${botReplyMessageFields}
  }
`;
