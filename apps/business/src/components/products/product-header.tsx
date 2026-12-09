'use client';

import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';

import type { SelectOption } from '@intellisupport/ui';
import { Button, SearchInput, Select } from '@intellisupport/ui';

export type ProductHeaderVariant = 'products' | 'create' | 'edit';

export interface ProductHeaderProps {
  variant: ProductHeaderVariant;
  productName?: string;
}

const PRODUCT_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'Category' },
  { value: 'software', label: 'Software' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'services', label: 'Services' },
];

const PRODUCT_INQUIRY_VOLUME_OPTIONS: SelectOption[] = [
  { value: 'high-to-low', label: 'Inquiry Volume: High to Low' },
  { value: 'low-to-high', label: 'Inquiry Volume: Low to High' },
];

const PRODUCT_SORT_OPTIONS: SelectOption[] = [
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'oldest', label: 'Sort: Oldest' },
];

export function ProductHeader({ variant, productName }: ProductHeaderProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [inquiryVolume, setInquiryVolume] = useState('high-to-low');
  const [sort, setSort] = useState('newest');
  const isProductsPage = variant === 'products';
  const isEditPage = variant === 'edit';

  return (
    <header className="ui-divider-border-b flex min-h-16 shrink-0 flex-nowrap items-center justify-between gap-3 bg-surface px-6 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <nav aria-label="Breadcrumb" className="mr-2 shrink-0 text-sm">
          <ol className="flex list-none items-center gap-1.5 text-text-muted">
            <li>Workspace</li>
            <li aria-hidden="true">/</li>
            {isProductsPage ? (
              <li aria-current="page" className="font-medium text-text-primary">
                Products
              </li>
            ) : (
              <>
                <li>
                  <button
                    type="button"
                    onClick={() => router.push('/products')}
                    className="transition-colors hover:text-text-primary"
                  >
                    Products
                  </button>
                </li>
                <li aria-hidden="true">/</li>
                <li
                  aria-current={isEditPage && productName ? undefined : 'page'}
                  className="font-medium text-text-primary"
                >
                  {isEditPage ? 'Edit Product' : 'Add Product'}
                </li>
                {isEditPage && productName && (
                  <>
                    <li aria-hidden="true">/</li>
                    <li
                      aria-current="page"
                      className="truncate font-medium text-text-primary"
                    >
                      {productName}
                    </li>
                  </>
                )}
              </>
            )}
          </ol>
        </nav>

        {isProductsPage && (
          <SearchInput
            size="sm"
            aria-label="Search products"
            placeholder="Search products, services, or providers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            containerClassName="min-w-64 max-w-md flex-1"
          />
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        {isProductsPage && (
          <>
            <Select
              ariaLabel="Filter by category"
              options={PRODUCT_CATEGORY_OPTIONS}
              value={category}
              onValueChange={setCategory}
              className="w-36 shrink-0"
            />

            <Select
              ariaLabel="Sort by inquiry volume"
              options={PRODUCT_INQUIRY_VOLUME_OPTIONS}
              value={inquiryVolume}
              onValueChange={setInquiryVolume}
              className="w-64 shrink-0"
            />

            <Select
              ariaLabel="Sort products"
              options={PRODUCT_SORT_OPTIONS}
              value={sort}
              onValueChange={setSort}
              className="w-40 shrink-0"
            />

            <Button size="sm" onClick={() => router.push('/products/new')}>
              Create Product
            </Button>
          </>
        )}

        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell size={18} aria-hidden="true" />
        </Button>
      </div>
    </header>
  );
}
