import { Suspense } from 'react';

import { ClientTopbar } from '@/components/client-topbar';
import { ProductGrid } from '@/components/store-front/product-grid';
import { StoreBanner } from '@/components/store-front/store-banner';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';

export default async function StoreFrontPage() {
  const user = await getClientSession();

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

          <ProductGrid />
        </div>
      </main>
    </>
  );
}

export const instant = false;
