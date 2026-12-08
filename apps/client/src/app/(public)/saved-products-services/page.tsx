import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { SavedProductList } from '@/components/saved-products/saved-product-list';

export default function SavedProductsServicesPage() {
  return (
    <main className="flex-1">
      <div className="client-container py-6 sm:py-8">
        <PageHeader
          title="Saved Product/Services"
          description="Manage your bookmarked solutions, request custom quotes, or initiate vendor discussions."
          button={{
            label: 'Browse Store Front',
            href: '/store/IntelliSupport%20Official%20Store',
            icon: <Plus className="h-4 w-4" />,
          }}
        />
        <SavedProductList />
      </div>
    </main>
  );
}
