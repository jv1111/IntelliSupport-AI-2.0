'use client';

import Image from 'next/image';
import { Bookmark } from 'lucide-react';
import { Button, Card, ToggleButton } from '@intellisupport/ui';
import type { StoreProductSample } from '@/sample/products';

export interface SavedProductCardProps {
  product: StoreProductSample;
  onSavedChange: (isSaved: boolean) => void;
}

export function SavedProductCard({
  product,
  onSavedChange,
}: SavedProductCardProps) {
  return (
    <Card
      variant="compact"
      className="flex flex-col gap-4 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-14 sm:w-20">
        <Image
          src={product.imageSrc}
          alt={product.title}
          fill
          sizes="(max-width: 639px) 100vw, 80px"
          className="object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="shrink-0 font-semibold text-brand-600">
            {product.category}
          </span>
          <span aria-hidden="true" className="text-text-subtle">
            •
          </span>
          <span className="truncate text-text-secondary">
            {product.provider}
          </span>
        </div>

        <h2 className="mt-1 truncate text-sm font-semibold text-text-primary sm:text-base">
          {product.title}
        </h2>

        <p className="mt-1 text-xs font-semibold text-text-primary">
          {product.startingPrice} {product.billingPeriod}
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2">
        <Button variant="primary" size="sm">
          Message Vendor
        </Button>
        <ToggleButton
          variant="bookmark"
          isToggled
          onToggle={onSavedChange}
          aria-label={`Remove ${product.title} from saved products and services`}
        >
          <Bookmark size={16} fill="currentColor" aria-hidden="true" />
        </ToggleButton>
      </div>
    </Card>
  );
}
