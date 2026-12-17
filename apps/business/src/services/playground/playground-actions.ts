'use server';

import { requestBusinessGraphQL } from '../business-graphql';
import { getBusinessProducts } from '../products/get-business-products';
import { businessProductFields } from '../products/graphql';
import type {
  PlaygroundMessageResponse,
  PlaygroundProductContext,
  SendPlaygroundCustomerMessageInput,
  SendPlaygroundGeminiMessageInput,
  SendPlaygroundMessageInput,
} from './types';

interface PlaygroundProductContextData {
  playgroundProductContext: PlaygroundProductContext;
}

interface PlaygroundMessageData {
  sendPlaygroundMessage: PlaygroundMessageResponse;
}

interface PlaygroundCustomerMessageData {
  sendPlaygroundCustomerMessage: string;
}

interface PlaygroundGeminiMessageData {
  sendPlaygroundGeminiMessage: string;
}

interface PlaygroundDeleteConversationData {
  deletePlaygroundConversation: boolean;
}

export async function getPlaygroundProducts() {
  return getBusinessProducts();
}

export async function getPlaygroundProductContext(
  productId: string,
): Promise<PlaygroundProductContext> {
  const result = await requestBusinessGraphQL<
    PlaygroundProductContextData,
    { productId: string }
  >(
    `mutation PlaygroundProductContext($productId: String!) {
      playgroundProductContext(productId: $productId) {
        product {
          ${businessProductFields}
        }
        botMessages {
          id
          question
          type
        }
        conversation {
          id
          messages {
            senderType
            content
            createdAt
          }
        }
      }
    }`,
    { productId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.playgroundProductContext;
}

export async function sendPlaygroundMessage(
  input: SendPlaygroundMessageInput,
): Promise<PlaygroundMessageResponse> {
  const result = await requestBusinessGraphQL<
    PlaygroundMessageData,
    { input: SendPlaygroundMessageInput }
  >(
    `mutation SendPlaygroundMessage($input: PlaygroundMessageInput!) {
      sendPlaygroundMessage(input: $input) {
        conversationId
        question
        answer
        source
        nextFollowUps {
          id
          prompt
        }
      }
    }`,
    { input },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.sendPlaygroundMessage;
}

export async function sendPlaygroundGeminiMessage(
  input: SendPlaygroundGeminiMessageInput,
): Promise<string> {
  const result = await requestBusinessGraphQL<
    PlaygroundGeminiMessageData,
    SendPlaygroundGeminiMessageInput
  >(
    `mutation SendPlaygroundGeminiMessage(
      $productId: String!,
      $conversationId: String!,
      $content: String!
    ) {
      sendPlaygroundGeminiMessage(
        productId: $productId,
        conversationId: $conversationId,
        content: $content
      )
    }`,
    input,
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.sendPlaygroundGeminiMessage;
}

export async function sendPlaygroundCustomerMessage(
  input: SendPlaygroundCustomerMessageInput,
): Promise<string> {
  const result = await requestBusinessGraphQL<
    PlaygroundCustomerMessageData,
    SendPlaygroundCustomerMessageInput
  >(
    `mutation SendPlaygroundCustomerMessage(
      $productId: String!,
      $conversationId: String!,
      $content: String!
    ) {
      sendPlaygroundCustomerMessage(
        productId: $productId,
        conversationId: $conversationId,
        content: $content
      )
    }`,
    input,
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.sendPlaygroundCustomerMessage;
}

export async function deletePlaygroundConversation(
  productId: string,
): Promise<boolean> {
  const result = await requestBusinessGraphQL<
    PlaygroundDeleteConversationData,
    { productId: string }
  >(
    `mutation DeletePlaygroundConversation($productId: String!) {
      deletePlaygroundConversation(productId: $productId)
    }`,
    { productId },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.deletePlaygroundConversation;
}
