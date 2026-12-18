'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import {
  Badge,
  ImagePlaceholder,
  ProductCard,
  SearchInput,
} from '@intellisupport/ui';

import { BusinessHeader } from '@/components/shared/business-header';
import { getPlaygroundProducts } from '@/services/playground/playground-actions';
import { getMyStore } from '@/services/store/store-actions';
import type { StoreInformation } from '@/services/store/types';
import type { BusinessProduct } from '@/services/products/types';

const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export default function PlaygroundPage() {
  const router = useRouter();

  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [store, setStore] = useState<StoreInformation | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isStoreLoading, setIsStoreLoading] = useState(true);
  const [error, setError] = useState('');
  const [storeError, setStoreError] = useState('');

  useEffect(() => {
    let cancelled = false;

    getPlaygroundProducts()
      .then((result) => {
        if (!cancelled) {
          setProducts(result);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load products. Please try again.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    getMyStore()
      .then((result) => {
        if (!cancelled) {
          setStore(result);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setStoreError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load store information.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsStoreLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      if (query.length === 0) return true;

      return [
        product.name,
        product.description,
        product.organization ?? '',
        product.sku ?? '',
      ]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [products, search]);

  return (
    <div className="flex h-full flex-col">
      <BusinessHeader
        breadcrumbs={[
          {
            label: 'Playground',
            current: true,
            emphasized: true,
          },
        ]}
        leftContent={
          <SearchInput
            size="sm"
            aria-label="Search playground products"
            placeholder="Search products or services..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            containerClassName="min-w-64 max-w-md flex-1"
          />
        }
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-subtle/40">
        <div className="px-6 pt-6 pb-4">
          <section className="rounded-2xl border border-white/15 bg-linear-to-r from-brand-900 via-brand-600 to-[#7226a8] px-5 py-6 text-white shadow-xl shadow-brand-950/15 sm:px-7">
            <Badge variant="neutral">
              <span className="text-3xs font-semibold tracking-[0.12em] text-white uppercase">
                Storefront Preview
              </span>
            </Badge>

            <h1 className="mt-3 text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
              {store?.name ||
                (isStoreLoading
                  ? 'Loading store...'
                  : 'Store name unavailable')}
            </h1>

            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">
              {store?.description ||
                (isStoreLoading
                  ? 'Loading store description...'
                  : storeError || 'Store description unavailable.')}
            </p>
          </section>

          <div className="mt-5 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-text-primary">
              Products and Services
            </h2>

            <span className="text-xs text-text-muted">
              {visibleProducts.length} items
            </span>
          </div>

          {isLoading ? (
            <div className="mt-4 rounded-xl border border-border bg-surface px-5 py-10 text-center text-sm text-text-secondary">
              Loading products...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-border bg-surface px-5 py-10 text-center text-sm text-feedback-danger-strong"
            >
              {error}
            </div>
          ) : visibleProducts.length > 0 ? (
            <section
              aria-label="Playground products and services"
              className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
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
                  showBookmark={false}
                  onInquireClick={() =>
                    router.push(`/playground/${product.id}/chat`)
                  }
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
          ) : (
            <div className="mt-4 rounded-xl border border-border bg-surface px-5 py-10 text-center text-sm text-text-secondary">
              No products or services match your search.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
