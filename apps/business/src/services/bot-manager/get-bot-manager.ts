import { requestBusinessGraphQL } from '../business-graphql';
import {
  botReplyConfigurationFields,
  botReplyConfigurationWithMessagesFields,
  botReplyMessageFields,
} from './graphql';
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

export async function getBusinessBotManagerSettings(): Promise<
  BusinessBotManagerSetting[]
> {
  const result = await requestBusinessGraphQL<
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

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.botManagerSettings;
}

export async function getBusinessBotReplyConfigurations(): Promise<
  BusinessBotReplyConfiguration[]
> {
  const result = await requestBusinessGraphQL<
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

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.botReplyConfigurations;
}

export async function getBusinessBotReplyConfiguration(
  id: string,
): Promise<BusinessBotReplyConfiguration | null> {
  const result = await requestBusinessGraphQL<
    BotReplyConfigurationData,
    { id: string }
  >(
    `query BusinessBotReplyConfiguration($id: String!) {
      botReplyConfiguration(id: $id) {
${botReplyConfigurationWithMessagesFields}
      }
    }`,
    { id },
  );

  if (!result.success) {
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
  const result = await requestBusinessGraphQL<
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

  if (!result.success) {
    if (result.message.includes('Bot reply message not found')) {
      return null;
    }

    throw new Error(result.message);
  }

  return result.data.botReplyMessage;
}
