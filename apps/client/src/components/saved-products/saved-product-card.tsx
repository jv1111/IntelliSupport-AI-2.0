'use client';

import Image from 'next/image';
import { Bookmark } from 'lucide-react';

import {
  Button,
  ImagePlaceholder,
  ProductRowCard,
  ToggleButton,
} from '@intellisupport/ui';

import { formatProductPrice } from '@/lib/product-format';
import type { StoreProduct } from '@/services/store/types';

export interface SavedProductCardProps {
  product: StoreProduct;
  isPending: boolean;
  onSavedChange: (isSaved: boolean) => void;
}

export function SavedProductCard({
  product,
  isPending,
  onSavedChange,
}: SavedProductCardProps) {
  return (
    <ProductRowCard
      image={
        product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 639px) 100vw, 80px"
            className="object-cover"
          />
        ) : (
          <ImagePlaceholder />
        )
      }
      category="Product"
      provider={product.organization || 'Your store'}
      title={product.name}
      startingPrice={formatProductPrice(product.price)}
      billingPeriod=""
      actions={
        <>
          <Button variant="primary" size="sm">
            Message Vendor
          </Button>
          <ToggleButton
            variant="bookmark"
            isToggled
            disabled={isPending}
            onToggle={onSavedChange}
            aria-label={`Remove ${product.name} from saved products and services`}
          >
            <Bookmark size={16} fill="currentColor" aria-hidden="true" />
          </ToggleButton>
        </>
      }
    />
  );
}
