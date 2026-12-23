'use client';

import { useState } from 'react';

import { ErrorMessage } from '@intellisupport/ui';

import { ListToolbar } from '@/components/list-toolbar';
import { PriceFilter } from '@/components/price-filter';
import { filterProducts, type PriceSort } from '@/lib/product-filter';
import type { StoreProduct } from '@/services/store/types';
import { SavedProductCard } from './saved-product-card';

interface SavedProductListProps {
  products: StoreProduct[];
  onBookmarkChange: (
    productId: string,
    isBookmarked: boolean,
  ) => Promise<boolean>;
}

export function SavedProductList({
  products: initialProducts,
  onBookmarkChange,
}: SavedProductListProps) {
  const [savedProducts, setSavedProducts] = useState(initialProducts);
  const [previousInitialProducts, setPreviousInitialProducts] =
    useState(initialProducts);

  if (previousInitialProducts !== initialProducts) {
    setPreviousInitialProducts(initialProducts);
    setSavedProducts(initialProducts);
  }

  const [pendingBookmarks, setPendingBookmarks] = useState<Set<string>>(
    () => new Set(),
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PriceSort>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [error, setError] = useState('');

  const visibleProducts = filterProducts(savedProducts, {
    query,
    sort,
    minPrice,
    maxPrice,
  });

  const handleBookmarkChange = async (
    productId: string,
    isBookmarked: boolean,
  ) => {
    if (pendingBookmarks.has(productId)) {
      return;
    }

    setError('');
    setPendingBookmarks((current) => new Set(current).add(productId));

    try {
      const savedState = await onBookmarkChange(productId, isBookmarked);

      if (savedState !== isBookmarked) {
        throw new Error('Unable to update the bookmark. Please try again.');
      }

      if (!savedState) {
        setSavedProducts((current) =>
          current.filter((product) => product.id !== productId),
        );
      }
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to update the bookmark. Please try again.',
      );
    } finally {
      setPendingBookmarks((current) => {
        const next = new Set(current);
        next.delete(productId);
        return next;
      });
    }
  };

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

      <ErrorMessage message={error} variant="inline" className="mt-4" />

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
              key={product.id}
              product={product}
              isPending={pendingBookmarks.has(product.id)}
              onSavedChange={(isSaved) => {
                void handleBookmarkChange(product.id, isSaved);
              }}
            />
          ))}
        </section>
      )}
    </>
  );
}
