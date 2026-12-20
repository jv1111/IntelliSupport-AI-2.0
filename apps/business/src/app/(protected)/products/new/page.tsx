import { ProductFormPage } from '@/components/products/product-form-page';
import {
  createBusinessProduct,
  deleteBusinessProduct,
} from '@/services/products/product-actions';

export default function CreateProductPage() {
  return (
    <ProductFormPage
      mode="create"
      onSubmitProduct={createBusinessProduct}
      onDeleteProduct={deleteBusinessProduct}
    />
  );
}
