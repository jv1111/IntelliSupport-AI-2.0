import { SampleHeader } from '@/components/products/sample-header';
import { SampleProductList } from '@/components/products/sample-product-list';

export default function SampleProductsPage() {
  return (
    <div className="flex h-full flex-col">
      <SampleHeader />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <SampleProductList />
      </div>
    </div>
  );
}
