export type KnowledgeArticleGroup = 'generic' | 'specific';

export interface BusinessKnowledgeArticle {
  id: string;
  title: string;
  topic: string;
  content: string;
  productId: string | null;
  productName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessKnowledgeArticleInput {
  title: string;
  topic: string;
  content: string;
  productId: string | null;
}

export interface BusinessKnowledgeArticleUpdateInput {
  title?: string | null;
  topic?: string | null;
  content?: string | null;
  productId?: string | null;
}
