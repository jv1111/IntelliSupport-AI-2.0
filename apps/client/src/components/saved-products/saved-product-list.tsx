'use client';

import { useState } from 'react';
import { ListToolbar } from '@/components/list-toolbar';
import { PriceFilter } from '@/components/price-filter';
import { filterProducts, type PriceSort } from '@/lib/product-filter';
import { savedProducts as sampleSavedProducts } from '@/sample/products';
import { SavedProductCard } from './saved-product-card';

export function SavedProductList() {
  const [savedProducts, setSavedProducts] = useState(sampleSavedProducts);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PriceSort>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const visibleProducts = filterProducts(savedProducts, {
    query,
    sort,
    minPrice,
    maxPrice,
  });

  return (
    <>
      <ListToolbar
        searchLabel="Search saved products and services"
        searchPlaceholder="Search saved products and services"
        query={query}
        onQueryChange={setQuery}
      >
        <PriceFilter
          sort={sort}
          onSortChange={setSort}
          minPrice={minPrice}
          onMinPriceChange={setMinPrice}
          maxPrice={maxPrice}
          onMaxPriceChange={setMaxPrice}
        />
      </ListToolbar>

      {visibleProducts.length === 0 ? (
        <p className="mt-6 text-sm text-text-secondary">
          No saved products or services found.
        </p>
      ) : (
        <section
          aria-label="Saved products and services"
          className="mt-6 flex flex-col gap-4"
        >
          {visibleProducts.map((product) => (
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
      )}
    </>
  );
}
