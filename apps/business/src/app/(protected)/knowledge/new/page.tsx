import { KnowledgeFormPage } from '@/components/knowledge/knowledge-form-page';
import { createBusinessKnowledgeArticle } from '@/services/knowledge/knowledge-actions';
import { getBusinessProducts } from '@/services/products/get-business-products';

export default async function CreateKnowledgeArticlePage() {
  const products = await getBusinessProducts();

  return (
    <KnowledgeFormPage
      mode="create"
      products={products.map(({ id, name }) => ({ id, name }))}
      onSubmitArticle={createBusinessKnowledgeArticle}
    />
  );
}
