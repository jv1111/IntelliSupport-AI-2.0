import { notFound, redirect } from 'next/navigation';

import { ProductFormPage } from '@/components/products/product-form-page';
import { getBusinessProduct } from '@/services/products/get-business-products';
import {
  deleteBusinessProduct,
  updateBusinessProduct,
} from '@/services/products/product-actions';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = await getBusinessProduct(productId);

  if (!product) {
    notFound();
  }

  if (product.isSample) {
    redirect('/products');
  }

  const updateProduct = updateBusinessProduct.bind(null, product.id);

  return (
    <ProductFormPage
      mode="edit"
      initialValues={{
        productName: product.name,
        sku: product.sku ?? '',
        price: product.price?.toString() ?? '',
        description: product.description,
        organization: product.organization ?? '',
        imageSrc: product.imageUrl ?? '',
      }}
      onSubmitProduct={updateProduct}
      onDeleteProduct={deleteBusinessProduct}
    />
  );
}
