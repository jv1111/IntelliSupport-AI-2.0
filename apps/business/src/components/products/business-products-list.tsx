'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { ImagePlaceholder } from '@intellisupport/ui';

import { BusinessProductCard } from '@/components/products/business-product-card';
import type { BusinessProduct } from '@/services/products/types';

const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

type DeleteProductResult =
  { success: true } | { success: false; message: string };

interface BusinessProductsListProps {
  products: BusinessProduct[];
  onDeleteProduct: (id: string) => Promise<DeleteProductResult>;
}

export function BusinessProductsList({
  products,
  onDeleteProduct,
}: BusinessProductsListProps) {
  const router = useRouter();
  const [deleteError, setDeleteError] = useState('');

  const handleDelete = async (id: string): Promise<boolean> => {
    setDeleteError('');

    try {
      const result = await onDeleteProduct(id);

      if (!result.success) {
        setDeleteError(result.message);
        return false;
      }

      router.refresh();
      return true;
    } catch {
      setDeleteError('Unable to delete the product. Please try again.');
      return false;
    }
  };

  return (
    <>
      {deleteError && (
        <p role="alert" className="mb-4 text-sm text-feedback-danger-strong">
          {deleteError}
        </p>
      )}
      <section
        aria-label="Products and services"
        className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {products.map((product) => (
          <BusinessProductCard
            key={product.id}
            productId={product.id}
            isSample={product.isSample}
            category="Product"
            provider={product.organization || 'Your store'}
            title={product.name}
            description={product.description}
            startingPrice={
              product.price === null
                ? 'Not set'
                : phpFormatter.format(product.price)
            }
            billingPeriod=""
            inquiryCount={0}
            onDeleteClick={() => handleDelete(product.id)}
            image={
              product.imageUrl ? (
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  unoptimized
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
                  className="object-cover"
                />
              ) : (
                <ImagePlaceholder />
              )
            }
          />
        ))}
      </section>
    </>
  );
}
