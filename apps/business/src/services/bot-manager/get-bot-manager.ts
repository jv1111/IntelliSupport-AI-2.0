import { requestBotManagerGraphQL } from './graphql';
import type {
  BusinessBotManagerSetting,
  BusinessBotReplyConfiguration,
  BusinessBotReplyMessage,
} from './types';

interface BotManagerSettingsData {
  botManagerSettings: BusinessBotManagerSetting[];
}

interface BotReplyConfigurationsData {
  botReplyConfigurations: BusinessBotReplyConfiguration[];
}

interface BotReplyConfigurationData {
  botReplyConfiguration: BusinessBotReplyConfiguration;
}

interface BotReplyMessageData {
  botReplyMessage: BusinessBotReplyMessage;
}

const botReplyConfigurationFields = `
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

const botReplyMessageFields = `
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

export async function getBusinessBotManagerSettings(): Promise<
  BusinessBotManagerSetting[]
> {
  const result = await requestBotManagerGraphQL<
    BotManagerSettingsData,
    Record<string, never>
  >(
    `query BusinessBotManagerSettings {
      botManagerSettings {
        id
        key
        enabled
        createdAt
        updatedAt
      }
    }`,
    {},
  );

  if (result.success === false) {
    throw new Error(result.message);
  }

  return result.data.botManagerSettings;
}

export async function getBusinessBotReplyConfigurations(): Promise<
  BusinessBotReplyConfiguration[]
> {
  const result = await requestBotManagerGraphQL<
    BotReplyConfigurationsData,
    Record<string, never>
  >(
    `query BusinessBotReplyConfigurations {
      botReplyConfigurations {
        ${botReplyConfigurationFields}
      }
    }`,
    {},
  );

  if (result.success === false) {
    throw new Error(result.message);
  }

  return result.data.botReplyConfigurations;
}

export async function getBusinessBotReplyConfiguration(
  id: string,
): Promise<BusinessBotReplyConfiguration | null> {
  const result = await requestBotManagerGraphQL<
    BotReplyConfigurationData,
    { id: string }
  >(
    `query BusinessBotReplyConfiguration($id: String!) {
      botReplyConfiguration(id: $id) {
        ${botReplyConfigurationFields}
        messages {
          ${botReplyMessageFields}
        }
      }
    }`,
    { id },
  );

  if (result.success === false) {
    if (result.message.includes('Bot reply configuration not found')) {
      return null;
    }

    throw new Error(result.message);
  }

  return result.data.botReplyConfiguration;
}

export async function getBusinessBotReplyMessage(
  id: string,
): Promise<BusinessBotReplyMessage | null> {
  const result = await requestBotManagerGraphQL<
    BotReplyMessageData,
    { id: string }
  >(
    `query BusinessBotReplyMessage($id: String!) {
      botReplyMessage(id: $id) {
        ${botReplyMessageFields}
        productName
        messageNumber
      }
    }`,
    { id },
  );

  if (result.success === false) {
    if (result.message.includes('Bot reply message not found')) {
      return null;
    }

    throw new Error(result.message);
  }

  return result.data.botReplyMessage;
}
