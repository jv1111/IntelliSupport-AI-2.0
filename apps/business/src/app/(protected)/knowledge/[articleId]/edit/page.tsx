import { notFound } from 'next/navigation';

import { KnowledgeFormPage } from '@/components/knowledge/knowledge-form-page';
import { updateBusinessKnowledgeArticle } from '@/services/knowledge/knowledge-actions';
import { getBusinessKnowledgeArticle } from '@/services/knowledge/get-business-knowledge-articles';
import { getBusinessProducts } from '@/services/products/get-business-products';

export default async function EditKnowledgeArticlePage({
  params,
}: {
  params: Promise<{ articleId: string }>;
}) {
  const { articleId } = await params;
  const [article, products] = await Promise.all([
    getBusinessKnowledgeArticle(articleId),
    getBusinessProducts(),
  ]);

  if (!article) {
    notFound();
  }

  const updateArticle = updateBusinessKnowledgeArticle.bind(null, article.id);

  return (
    <KnowledgeFormPage
      mode="edit"
      products={products.map(({ id, name }) => ({ id, name }))}
      initialValues={{
        title: article.title,
        group: article.productId === null ? 'generic' : 'specific',
        productId: article.productId,
        topic: article.topic,
        content: article.content,
      }}
      onSubmitArticle={updateArticle}
    />
  );
}
