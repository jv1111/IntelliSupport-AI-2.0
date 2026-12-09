import { notFound } from 'next/navigation';

import { ProductFormPage } from '@/components/products/product-form-page';
import { getBusinessProduct } from '@/sample/products';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = getBusinessProduct(productId);

  if (!product) {
    notFound();
  }

  return (
    <ProductFormPage
      mode="edit"
      initialValues={{
        productName: product.title,
        sku: product.modelSku,
        description: product.description,
        organization: product.organization,
        imageSrc: product.imageSrc,
        imageName: product.imageName,
        imageSize: product.imageSize,
      }}
    />
  );
}
