import { ProductsBanner } from '@/components/products/products-banner';
import { ProductHeader } from '@/components/products/product-header';
import { BusinessProductsList } from '@/components/products/business-products-list';
import { deleteBusinessProduct } from '@/services/products/product-actions';
import { getBusinessProducts } from '@/services/products/get-business-products';

export default async function ProductsPage() {
  const products = await getBusinessProducts();

  return (
    <div className="flex h-full flex-col">
      <ProductHeader variant="products" />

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
