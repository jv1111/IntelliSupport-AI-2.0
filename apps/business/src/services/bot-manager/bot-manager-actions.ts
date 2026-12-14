'use server';

import { revalidatePath } from 'next/cache';

import { requestBotManagerGraphQL } from './graphql';
import type {
  BusinessBotManagerSetting,
  BusinessBotReplyConfiguration,
  BusinessBotReplyConfigurationInput,
  BusinessBotReplyConfigurationUpdateInput,
  BotManagerSettingKey,
} from './types';

interface BotManagerData {
  updateBotManagerSetting?: BusinessBotManagerSetting;
  createBotReplyConfiguration?: BusinessBotReplyConfiguration;
  updateBotReplyConfiguration?: BusinessBotReplyConfiguration;
  deleteBotReplyConfiguration?: boolean;
}

const replyConfigurationFields = `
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
  messages {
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
  }
`;

export async function updateBusinessBotManagerSetting(
  key: BotManagerSettingKey,
  enabled: boolean,
) {
  const result = await requestBotManagerGraphQL<
    BotManagerData,
    { input: { key: BotManagerSettingKey; enabled: boolean } }
  >(
    `mutation UpdateBotManagerSetting($input: UpdateBotManagerSettingInput!) {
      updateBotManagerSetting(input: $input) {
        id
        key
        enabled
        createdAt
        updatedAt
      }
    }`,
    { input: { key, enabled } },
  );

  if (!result.success) {
    return result;
  }

  const setting = result.data.updateBotManagerSetting;

  if (!setting) {
    return {
      success: false as const,
      message: 'Unable to update the bot setting. Please try again.',
    };
  }

  revalidatePath('/bot-manager');

  return { success: true as const, setting };
}

export async function createBusinessBotReplyConfiguration(
  input: BusinessBotReplyConfigurationInput,
) {
  const result = await requestBotManagerGraphQL<
    BotManagerData,
    { input: BusinessBotReplyConfigurationInput }
  >(
    `mutation CreateBotReplyConfiguration(
      $input: CreateBotReplyConfigurationInput!
    ) {
      createBotReplyConfiguration(input: $input) {
        ${replyConfigurationFields}
      }
    }`,
    { input },
  );

  if (!result.success) {
    return result;
  }

  const configuration = result.data.createBotReplyConfiguration;

  if (!configuration) {
    return {
      success: false as const,
      message: 'Unable to create the instant chat reply. Please try again.',
    };
  }

  revalidatePath('/bot-manager');
  revalidatePath('/bot-manager/editor');

  return { success: true as const, configuration };
}

export async function updateBusinessBotReplyConfiguration(
  id: string,
  input: BusinessBotReplyConfigurationUpdateInput,
) {
  const result = await requestBotManagerGraphQL<
    BotManagerData,
    {
      id: string;
      input: BusinessBotReplyConfigurationUpdateInput;
    }
  >(
    `mutation UpdateBotReplyConfiguration(
      $id: String!
      $input: UpdateBotReplyConfigurationInput!
    ) {
      updateBotReplyConfiguration(id: $id, input: $input) {
        ${replyConfigurationFields}
      }
    }`,
    { id, input },
  );

  if (!result.success) {
    return result;
  }

  const configuration = result.data.updateBotReplyConfiguration;

  if (!configuration) {
    return {
      success: false as const,
      message: 'Unable to update the instant chat reply. Please try again.',
    };
  }

  revalidatePath('/bot-manager');
  revalidatePath('/bot-manager/editor');

  return { success: true as const, configuration };
}

export async function deleteBusinessBotReplyConfiguration(id: string) {
  const result = await requestBotManagerGraphQL<BotManagerData, { id: string }>(
    `mutation DeleteBotReplyConfiguration($id: String!) {
      deleteBotReplyConfiguration(id: $id)
    }`,
    { id },
  );

  if (!result.success) {
    return result;
  }

  if (!result.data.deleteBotReplyConfiguration) {
    return {
      success: false as const,
      message: 'Unable to delete the instant chat replies. Please try again.',
    };
  }

  revalidatePath('/bot-manager');

  return { success: true as const };
}
