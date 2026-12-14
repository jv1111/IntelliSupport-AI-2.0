import { SampleHeader } from '@/components/products/sample-header';
import { SampleProductList } from '@/components/products/sample-product-list';
import { getBusinessSamples } from '@/services/samples/get-business-samples';
import {
  addBusinessSampleProduct,
  addAllBusinessSampleProducts,
  removeBusinessSampleProduct,
  removeAllBusinessSampleProducts,
} from '@/services/samples/sample-actions';

export default async function SampleProductsPage() {
  const products = await getBusinessSamples();

  return (
    <div className="flex h-full flex-col">
      <SampleHeader />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <SampleProductList
          products={products}
          onAddSampleProduct={addBusinessSampleProduct}
          onAddAllSampleProducts={addAllBusinessSampleProducts}
          onRemoveSampleProduct={removeBusinessSampleProduct}
          onRemoveAllSampleProducts={removeAllBusinessSampleProducts}
        />
      </div>
    </div>
  );
}
