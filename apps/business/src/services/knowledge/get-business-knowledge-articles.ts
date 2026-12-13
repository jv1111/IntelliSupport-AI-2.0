import { requestBusinessGraphQL } from '../business-graphql';
import type { BusinessKnowledgeArticle } from './types';

interface KnowledgeArticlesData {
  knowledgeArticles: BusinessKnowledgeArticle[];
}

interface KnowledgeArticleData {
  knowledgeArticle: BusinessKnowledgeArticle;
}

export async function getBusinessKnowledgeArticles(): Promise<
  BusinessKnowledgeArticle[]
> {
  const result = await requestBusinessGraphQL<
    KnowledgeArticlesData,
    Record<string, never>
  >(
    'query BusinessKnowledgeArticles { knowledgeArticles { id title topic content productId productName createdAt updatedAt } }',
    {},
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data.knowledgeArticles;
}

export async function getBusinessKnowledgeArticle(
  id: string,
): Promise<BusinessKnowledgeArticle | null> {
  const result = await requestBusinessGraphQL<
    KnowledgeArticleData,
    { id: string }
  >(
    'query BusinessKnowledgeArticle($id: String!) { knowledgeArticle(id: $id) { id title topic content productId productName createdAt updatedAt } }',
    { id },
  );

  if (!result.success) {
    if (result.message.includes('Knowledge article not found')) {
      return null;
    }

    throw new Error(result.message);
  }

  return result.data.knowledgeArticle;
}
