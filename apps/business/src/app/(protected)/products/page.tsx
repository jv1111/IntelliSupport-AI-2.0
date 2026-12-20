import { ProductsBanner } from '@/components/products/products-banner';
import { ProductHeader } from '@/components/products/product-header';
import { BusinessProductsList } from '@/components/products/business-products-list';
import { normalizeSearchQuery } from '@/lib/search';
import { deleteBusinessProduct } from '@/services/products/product-actions';
import { getBusinessProducts } from '@/services/products/get-business-products';

interface ProductsPageProps {
  searchParams: Promise<{
    search?: string | string[];
  }>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;
  const searchParam = Array.isArray(params.search)
    ? params.search[0]
    : params.search;
  const search = normalizeSearchQuery(searchParam ?? '');
  const products = await getBusinessProducts(search);

  return (
    <div className="flex h-full flex-col">
      <ProductHeader variant="products" search={search} />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <ProductsBanner />
        <BusinessProductsList
          products={products}
          onDeleteProduct={deleteBusinessProduct}
        />
      </div>
    </div>
  );
}
