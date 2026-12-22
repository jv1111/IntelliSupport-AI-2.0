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
import type { StoreProductSample } from '@/sample/products';
import type { StoreProduct } from '@/services/store/types';

interface ProductGridProps {
  products: StoreProduct[];
  onSearch: (search: string) => Promise<StoreProduct[]>;
  isAuthenticated: boolean;
  authHref: string;
}

type StoreProductCard = StoreProductSample & {
  id: string;
};

const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

function toProductCard(product: StoreProduct): StoreProductCard {
  return {
    id: product.id,
    category: 'Product',
    provider: product.organization || 'Your store',
    title: product.name,
    description: product.description,
    startingPrice:
      product.price === null ? 'Not set' : phpFormatter.format(product.price),
    billingPeriod: '',
    imageSrc: product.imageUrl ?? '',
  };
}

export function ProductGrid({
  products: initialProducts,
  onSearch,
  isAuthenticated,
  authHref,
}: ProductGridProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [savedProducts, setSavedProducts] = useState<Set<string>>(
    () => new Set(),
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PriceSort>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [searchError, setSearchError] = useState('');
  const searchRequest = useRef(0);

  const visibleProducts = filterProducts(products.map(toProductCard), {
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

  const setProductSavedState = (productId: string, isSaved: boolean) => {
    setSavedProducts((current) => {
      const next = new Set(current);

      if (isSaved) {
        next.add(productId);
      } else {
        next.delete(productId);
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

      {visibleProducts.length === 0 ? (
        <p className="mt-6 text-sm text-text-secondary">
          No products or services found.
        </p>
      ) : (
        <section
          aria-label="Products and services"
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visibleProducts.map(({ id, imageSrc, ...product }) => (
            <ProductCard
              key={id}
              {...product}
              isSaved={savedProducts.has(id)}
              onBookmarkClick={(isSaved) => {
                if (!isAuthenticated) {
                  router.push(authHref);
                  return;
                }

                setProductSavedState(id, isSaved);
              }}
              onInquireClick={() => {
                if (!isAuthenticated) {
                  router.push(authHref);
                }
              }}
              image={
                imageSrc ? (
                  <Image
                    src={imageSrc}
                    alt={product.title}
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
