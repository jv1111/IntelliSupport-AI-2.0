'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ProductCard } from '@intellisupport/ui';

import { ListToolbar } from '@/components/list-toolbar';
import { PriceFilter } from '@/components/price-filter';
import { filterProducts, type PriceSort } from '@/lib/product-filter';
import { storeProducts } from '@/sample/products';

export function ProductGrid() {
  const [savedProducts, setSavedProducts] = useState<Set<string>>(
    () => new Set(),
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PriceSort>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const visibleProducts = filterProducts(storeProducts, {
    query,
    sort,
    minPrice,
    maxPrice,
  });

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
    <>
      <ListToolbar
        searchLabel="Search products and services"
        searchPlaceholder="Search products and services"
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
          No products or services found.
        </p>
      ) : (
        <section
          aria-label="Products and services"
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visibleProducts.map(({ imageSrc, ...product }) => (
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
      )}
    </>
  );
}
