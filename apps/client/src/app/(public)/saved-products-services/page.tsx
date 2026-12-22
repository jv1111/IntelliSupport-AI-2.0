import { redirect } from 'next/navigation';

import { ClientTopbar } from '@/components/client-topbar';
import { PageHeader } from '@/components/page-header';
import { SavedProductList } from '@/components/saved-products/saved-product-list';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import { getBookmarkedProducts } from '@/services/store/get-store-products';
import { setClientProductBookmark } from '@/services/store/store-actions';

export default async function SavedProductsServicesPage() {
  const user = await getClientSession();

  if (!user) {
    redirect(
      `/auth?mode=signin&returnTo=${encodeURIComponent('/saved-products-services')}`,
    );
  }

  const products = await getBookmarkedProducts();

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
              href: '/store/IntelliSupport%20Official%20Store',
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
