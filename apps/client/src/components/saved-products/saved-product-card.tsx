'use client';

import Image from 'next/image';
import { Bookmark } from 'lucide-react';
import { Button, ProductRowCard, ToggleButton } from '@intellisupport/ui';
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
    <ProductRowCard
      image={
        <Image
          src={product.imageSrc}
          alt={product.title}
          fill
          sizes="(max-width: 639px) 100vw, 80px"
          className="object-cover"
        />
      }
      category={product.category}
      provider={product.provider}
      title={product.title}
      startingPrice={product.startingPrice}
      billingPeriod={product.billingPeriod}
      actions={
        <>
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
        </>
      }
    />
  );
}
