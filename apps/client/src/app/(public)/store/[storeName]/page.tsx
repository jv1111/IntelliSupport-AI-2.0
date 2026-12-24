import { Suspense } from 'react';

import { ClientTopbar } from '@/components/client-topbar';
import { ProductGrid } from '@/components/store-front/product-grid';
import { StoreBanner } from '@/components/store-front/store-banner';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import {
  getBookmarkedProducts,
  getStoreProducts,
  searchStores,
} from '@/services/store/get-store-products';
import { setClientProductBookmark } from '@/services/store/store-actions';

interface StoreFrontPageProps {
  params: Promise<{
    storeName: string;
  }>;
}

export default async function StoreFrontPage({ params }: StoreFrontPageProps) {
  const { storeName } = await params;
  const user = await getClientSession();
  const stores = await searchStores(storeName);
  const matchingStore = stores.find(
    (store) =>
      store.slug === storeName ||
      store.name.trim().toLowerCase() === storeName.trim().toLowerCase(),
  );
  const storeSlug = matchingStore?.slug ?? storeName;

  const [products, bookmarkedProducts] = await Promise.all([
    getStoreProducts(storeSlug),
    user ? getBookmarkedProducts() : Promise.resolve([]),
  ]);

  async function searchProducts(search: string) {
    'use server';

    return getStoreProducts(storeSlug, search);
  }

  return (
    <>
      <Suspense fallback={null}>
        <ClientTopbar
          username={user?.username}
          onLogout={user ? logoutClientAccount : undefined}
        />
      </Suspense>

      <main className="flex-1">
        <div className="client-container py-6 sm:py-8">
          <StoreBanner
            title="IntelliSupport Official Store"
            description="Empower your customer support with verified AI-powered products, automated workflows, plug-and-play agents, and specialized ticketing solutions."
          />

          <ProductGrid
            key={storeName}
            storeSlug={storeSlug}
            products={products}
            onSearch={searchProducts}
            isAuthenticated={Boolean(user)}
            authHref={`/${encodeURIComponent(storeName)}/auth?mode=signin`}
            bookmarkedProductIds={bookmarkedProducts.map(
              (product) => product.id,
            )}
            onBookmarkChange={setClientProductBookmark}
          />
        </div>
      </main>
    </>
  );
}

export const instant = false;
