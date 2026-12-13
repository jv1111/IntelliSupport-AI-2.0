'use server';

import { revalidatePath } from 'next/cache';

import { requestBusinessGraphQL } from '../business-graphql';
import type {
  BusinessKnowledgeArticle,
  BusinessKnowledgeArticleInput,
  BusinessKnowledgeArticleUpdateInput,
} from './types';

interface KnowledgeData {
  createKnowledgeArticle?: BusinessKnowledgeArticle;
  updateKnowledgeArticle?: BusinessKnowledgeArticle;
  deleteKnowledgeArticle?: boolean;
}

export async function createBusinessKnowledgeArticle(
  input: BusinessKnowledgeArticleInput,
) {
  const result = await requestBusinessGraphQL<
    KnowledgeData,
    { input: BusinessKnowledgeArticleInput }
  >(
    'mutation CreateBusinessKnowledgeArticle($input: CreateKnowledgeArticleInput!) { createKnowledgeArticle(input: $input) { id title topic content productId productName createdAt updatedAt } }',
    { input },
  );

  if (!result.success) {
    return result;
  }

  const article = result.data.createKnowledgeArticle;

  if (!article) {
    return {
      success: false as const,
      message: 'Unable to create the knowledge article. Please try again.',
    };
  }

  revalidatePath('/knowledge');
  return { success: true as const, article };
}

export async function updateBusinessKnowledgeArticle(
  id: string,
  input: BusinessKnowledgeArticleUpdateInput,
) {
  const result = await requestBusinessGraphQL<
    KnowledgeData,
    { id: string; input: BusinessKnowledgeArticleUpdateInput }
  >(
    'mutation UpdateBusinessKnowledgeArticle($id: String!, $input: UpdateKnowledgeArticleInput!) { updateKnowledgeArticle(id: $id, input: $input) { id title topic content productId productName createdAt updatedAt } }',
    { id, input },
  );

  if (!result.success) {
    return result;
  }

  const article = result.data.updateKnowledgeArticle;

  if (!article) {
    return {
      success: false as const,
      message: 'Unable to update the knowledge article. Please try again.',
    };
  }

  revalidatePath('/knowledge');
  revalidatePath(`/knowledge/${id}/edit`);
  return { success: true as const, article };
}

export async function deleteBusinessKnowledgeArticle(id: string) {
  const result = await requestBusinessGraphQL<KnowledgeData, { id: string }>(
    'mutation DeleteBusinessKnowledgeArticle($id: String!) { deleteKnowledgeArticle(id: $id) }',
    { id },
  );

  if (!result.success) {
    return result;
  }

  if (!result.data.deleteKnowledgeArticle) {
    return {
      success: false as const,
      message: 'Unable to delete the knowledge article. Please try again.',
    };
  }

  revalidatePath('/knowledge');
  revalidatePath(`/knowledge/${id}/edit`);
  return { success: true as const };
}
