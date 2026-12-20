import { KnowledgeArticleList } from '@/components/knowledge/knowledge-article-list';
import { getBusinessKnowledgeArticles } from '@/services/knowledge/get-business-knowledge-articles';
import { deleteBusinessKnowledgeArticle } from '@/services/knowledge/knowledge-actions';

export default async function KnowledgePage() {
  const articles = await getBusinessKnowledgeArticles();

  return (
    <KnowledgeArticleList
      articles={articles}
      onDeleteArticle={deleteBusinessKnowledgeArticle}
    />
  );
}
