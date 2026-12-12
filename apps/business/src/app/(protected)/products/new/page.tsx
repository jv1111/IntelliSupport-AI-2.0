import { ProductFormPage } from '@/components/products/product-form-page';
import { createBusinessProduct } from '@/services/products/product-actions';

export default function CreateProductPage() {
  return (
    <ProductFormPage mode="create" onSubmitProduct={createBusinessProduct} />
  );
}
