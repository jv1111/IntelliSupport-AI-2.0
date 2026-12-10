'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { Badge, ProductCard, SearchInput, Select } from '@intellisupport/ui';

import { BusinessHeader } from '@/components/shared/business-header';
import { businessProducts } from '@/sample/products';

export default function PlaygroundPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return businessProducts.filter((product) => {
      const matchesCategory =
        category === 'all' || product.category === category;

      const matchesSearch =
        query.length === 0 ||
        [product.title, product.description, product.provider]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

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
        actions={
          <Select
            ariaLabel="Filter by category"
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'Product', label: 'Products' },
              { value: 'Service', label: 'Services' },
            ]}
            value={category}
            onValueChange={setCategory}
            className="w-40 shrink-0"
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
              Explore Your Storefront
            </h1>

            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">
              Preview how your products and services appear to customers in the
              IntelliSupport storefront.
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

          {visibleProducts.length > 0 ? (
            <section
              aria-label="Playground products and services"
              className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {visibleProducts.map(
                ({
                  productId,
                  imageSrc,
                  category,
                  provider,
                  title,
                  description,
                  startingPrice,
                  billingPeriod,
                }) => (
                  <ProductCard
                    key={productId}
                    category={category}
                    provider={provider}
                    title={title}
                    description={description}
                    startingPrice={startingPrice}
                    billingPeriod={billingPeriod}
                    showBookmark={false}
                    onInquireClick={() =>
                      router.push(`/playground/${productId}/chat`)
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
                ),
              )}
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
