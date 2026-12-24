'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import {
  ErrorMessage,
  ImagePlaceholder,
  ProductCard,
} from '@intellisupport/ui';

import { ListToolbar } from '@/components/list-toolbar';
import { PriceFilter } from '@/components/price-filter';
import { filterProducts, type PriceSort } from '@/lib/product-filter';
import { formatProductPrice } from '@/lib/product-format';
import type { StoreProduct } from '@/services/store/types';

interface ProductGridProps {
  storeSlug: string;
  products: StoreProduct[];
  onSearch: (search: string) => Promise<StoreProduct[]>;
  isAuthenticated: boolean;
  authHref: string;
  bookmarkedProductIds: string[];
  onBookmarkChange: (
    productId: string,
    isBookmarked: boolean,
  ) => Promise<boolean>;
}

export function ProductGrid({
  storeSlug,
  products: initialProducts,
  onSearch,
  isAuthenticated,
  authHref,
  bookmarkedProductIds,
  onBookmarkChange,
}: ProductGridProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [savedProducts, setSavedProducts] = useState<Set<string>>(
    () => new Set(bookmarkedProductIds),
  );
  const [previousBookmarkedProductIds, setPreviousBookmarkedProductIds] =
    useState(bookmarkedProductIds);

  if (previousBookmarkedProductIds !== bookmarkedProductIds) {
    setPreviousBookmarkedProductIds(bookmarkedProductIds);
    setSavedProducts(new Set(bookmarkedProductIds));
  }

  const [pendingBookmarks, setPendingBookmarks] = useState<Set<string>>(
    () => new Set(),
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PriceSort>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [searchError, setSearchError] = useState('');
  const [bookmarkError, setBookmarkError] = useState('');
  const searchRequest = useRef(0);

  const visibleProducts = filterProducts(products, {
    query: '',
    sort,
    minPrice,
    maxPrice,
  });

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setSearchError('');

    const requestId = ++searchRequest.current;

    void onSearch(nextQuery)
      .then((nextProducts) => {
        if (requestId === searchRequest.current) {
          setProducts(nextProducts);
        }
      })
      .catch((cause: unknown) => {
        if (requestId === searchRequest.current) {
          setSearchError(
            cause instanceof Error
              ? cause.message
              : 'Unable to search products. Please try again.',
          );
        }
      });
  };

  const handleBookmarkChange = async (
    productId: string,
    isBookmarked: boolean,
  ) => {
    if (!isAuthenticated) {
      router.push(authHref);
      return;
    }

    if (pendingBookmarks.has(productId)) {
      return;
    }

    setBookmarkError('');
    setPendingBookmarks((current) => new Set(current).add(productId));

    try {
      const savedState = await onBookmarkChange(productId, isBookmarked);

      if (savedState !== isBookmarked) {
        throw new Error('Unable to update the bookmark. Please try again.');
      }

      setSavedProducts((current) => {
        const next = new Set(current);

        if (savedState) {
          next.add(productId);
        } else {
          next.delete(productId);
        }

        return next;
      });
    } catch (cause: unknown) {
      setBookmarkError(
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
        searchLabel="Search products and services"
        searchPlaceholder="Search products and services"
        query={query}
        onQueryChange={handleQueryChange}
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

      <ErrorMessage message={searchError} variant="inline" className="mt-4" />
      <ErrorMessage message={bookmarkError} variant="inline" className="mt-4" />

      {visibleProducts.length === 0 ? (
        <p className="mt-6 text-sm text-text-secondary">
          No products or services found.
        </p>
      ) : (
        <section
          aria-label="Products and services"
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              category="Product"
              provider={product.organization || 'Your store'}
              title={product.name}
              description={product.description}
              startingPrice={formatProductPrice(product.price)}
              billingPeriod=""
              isSaved={savedProducts.has(product.id)}
              onBookmarkClick={(isSaved) => {
                void handleBookmarkChange(product.id, isSaved);
              }}
              onInquireClick={() => {
                if (!isAuthenticated) {
                  router.push(authHref);
                  return;
                }

                router.push(
                  `/conversations/${encodeURIComponent(storeSlug)}?inquiryProductId=${encodeURIComponent(product.id)}&inquiryProductName=${encodeURIComponent(product.name)}`,
                );
              }}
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
      )}
    </>
  );
}
