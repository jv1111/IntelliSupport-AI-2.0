'use client';

import { useState } from 'react';
import { savedProducts as sampleSavedProducts } from '@/sample/products';
import { SavedProductCard } from './saved-product-card';

export function SavedProductList() {
  const [savedProducts, setSavedProducts] = useState(sampleSavedProducts);

  return (
    <section
      aria-label="Saved products and services"
      className="mt-6 flex flex-col gap-4"
    >
      {savedProducts.map((product) => (
        <SavedProductCard
          key={product.title}
          product={product}
          onSavedChange={(isSaved) => {
            if (!isSaved) {
              setSavedProducts((current) =>
                current.filter(
                  (savedProduct) => savedProduct.title !== product.title,
                ),
              );
            }
          }}
        />
      ))}
    </section>
  );
}
