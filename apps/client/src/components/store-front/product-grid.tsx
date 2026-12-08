'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ProductCard } from '@intellisupport/ui';

import { storeProducts } from '@/sample/products';

export function ProductGrid() {
  const [savedProducts, setSavedProducts] = useState<Set<string>>(
    () => new Set(),
  );

  const setProductSavedState = (title: string, isSaved: boolean) => {
    setSavedProducts((current) => {
      const next = new Set(current);

      if (isSaved) {
        next.add(title);
      } else {
        next.delete(title);
      }

      return next;
    });
  };

  return (
    <section
      aria-label="Products and services"
      className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {storeProducts.map(({ imageSrc, ...product }) => (
        <ProductCard
          key={product.title}
          {...product}
          isSaved={savedProducts.has(product.title)}
          onBookmarkClick={(isSaved) =>
            setProductSavedState(product.title, isSaved)
          }
          image={
            <Image
              src={imageSrc}
              alt=""
              fill
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
              className="object-cover"
            />
          }
        />
      ))}
    </section>
  );
}
