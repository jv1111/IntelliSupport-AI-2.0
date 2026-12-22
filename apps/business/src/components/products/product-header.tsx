'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { SelectOption } from '@intellisupport/ui';
import { Button, SearchInput, Select } from '@intellisupport/ui';

import {
  BusinessHeader,
  type BusinessHeaderBreadcrumb,
} from '@/components/shared/business-header';

export type ProductHeaderVariant = 'products' | 'create' | 'edit';

export interface ProductHeaderProps {
  variant: ProductHeaderVariant;
  productName?: string;
  search?: string;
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

export function ProductHeader({
  variant,
  productName,
  search: initialSearch = '',
}: ProductHeaderProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [previousInitialSearch, setPreviousInitialSearch] =
    useState(initialSearch);
  const [category, setCategory] = useState('all');
  const [inquiryVolume, setInquiryVolume] = useState('high-to-low');
  const [sort, setSort] = useState('newest');
  const isProductsPage = variant === 'products';
  const isEditPage = variant === 'edit';

  if (initialSearch !== previousInitialSearch) {
    setPreviousInitialSearch(initialSearch);
    setSearch(initialSearch);
  }

  useEffect(() => {
    if (!isProductsPage || search.trim() === initialSearch) {
      return;
    }

    const timeout = window.setTimeout(() => {
      const query = search.trim();

      router.replace(
        query ? `/products?search=${encodeURIComponent(query)}` : '/products',
        { scroll: false },
      );
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [initialSearch, isProductsPage, router, search]);

  const breadcrumbs: BusinessHeaderBreadcrumb[] = isProductsPage
    ? [
        {
          label: 'Products',
          current: true,
          emphasized: true,
        },
      ]
    : [
        {
          label: 'Products',
          href: '/products',
        },
        {
          label: isEditPage ? 'Edit Product' : 'Add Product',
          current: !isEditPage || !productName,
          emphasized: true,
        },
        ...(isEditPage && productName
          ? [
              {
                label: productName,
                current: true,
                emphasized: true,
                truncate: true,
              },
            ]
          : []),
      ];

  return (
    <BusinessHeader
      breadcrumbs={breadcrumbs}
      leftContent={
        isProductsPage ? (
          <SearchInput
            size="sm"
            aria-label="Search products"
            placeholder="Search products, services, or providers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            containerClassName="min-w-64 max-w-md flex-1"
          />
        ) : undefined
      }
      actions={
        isProductsPage ? (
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
        ) : undefined
      }
    />
  );
}
