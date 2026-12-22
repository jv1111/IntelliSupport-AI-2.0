import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { PageHeader } from '@/components/page-header';
import { SavedProductList } from '@/components/saved-products/saved-product-list';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import {
  getBookmarkedProducts,
  getStoreProducts,
  searchStores,
} from '@/services/store/get-store-products';
import { setClientProductBookmark } from '@/services/store/store-actions';

interface SavedProductsServicesPageProps {
  params: Promise<{
    storeName: string;
  }>;
}

export default async function SavedProductsServicesPage({
  params,
}: SavedProductsServicesPageProps) {
  const { storeName } = await params;
  const user = await getClientSession();
  const route = `/saved-products-services/${encodeURIComponent(storeName)}`;

  if (!user) {
    redirect(
      `/auth?mode=signin&returnTo=${encodeURIComponent(route)}`,
    );
  }

  const stores = await searchStores(storeName);
  const matchingStore = stores.find(
    (store) =>
      store.slug === storeName ||
      store.name.trim().toLowerCase() === storeName.trim().toLowerCase(),
  );
  const storeSlug = matchingStore?.slug ?? storeName;

  const [storeProducts, bookmarkedProducts] = await Promise.all([
    getStoreProducts(storeSlug),
    getBookmarkedProducts(),
  ]);

  const storeProductIds = new Set(
    storeProducts.map((product) => product.id),
  );

  const products = bookmarkedProducts.filter((product) =>
    storeProductIds.has(product.id),
  );

  return (
    <>
      <ClientTopbar username={user.username} onLogout={logoutClientAccount} />

      <main className="flex-1">
        <div className="client-container py-6 sm:py-8">
          <PageHeader
            title="Saved Product/Services"
            description="Manage your bookmarked solutions, request custom quotes, or initiate vendor discussions."
            button={{
              label: 'Browse Store Front',
              href: `/store/${encodeURIComponent(storeName)}`,
            }}
          />
          <SavedProductList
            products={products}
            onBookmarkChange={setClientProductBookmark}
          />
        </div>
      </main>
    </>
  );
}

export const instant = false;
