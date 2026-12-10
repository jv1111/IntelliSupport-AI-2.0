'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check, Plus, Trash2 } from 'lucide-react';

import { Button, ProductRowCard, SmallBadge } from '@intellisupport/ui';
import { sampleProducts } from '@/sample/sample-products';

export function SampleProductList() {
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const allAdded = addedIds.size === sampleProducts.length;
  const noneAdded = addedIds.size === 0;

  const toggleProduct = (productId: string) => {
    setAddedIds((current) => {
      const next = new Set(current);

      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }

      return next;
    });
  };

  const addAll = () => {
    setAddedIds(new Set(sampleProducts.map((product) => product.productId)));
  };

  const removeAll = () => {
    setAddedIds(new Set());
  };

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            Sample Products
          </h1>
          <p className="mt-1 max-w-xl text-sm text-text-secondary">
            Browse and instantly import pre-configured sample products into your
            workspace catalog for testing and evaluation.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="danger-soft"
            size="sm"
            disabled={noneAdded}
            onClick={removeAll}
          >
            Remove All
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={allAdded}
            onClick={addAll}
          >
            Add All
          </Button>
        </div>
      </div>

      <section
        aria-label="Sample products"
        className="mt-6 flex flex-col gap-4"
      >
        {sampleProducts.map((product) => {
          const isAdded = addedIds.has(product.productId);

          return (
            <ProductRowCard
              key={product.productId}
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
              status={
                isAdded ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                    <Check size={12} aria-hidden="true" />
                    Added
                  </span>
                ) : (
                  <SmallBadge variant="muted">Not added</SmallBadge>
                )
              }
              actions={
                isAdded ? (
                  <Button
                    variant="danger-soft"
                    size="sm"
                    className="w-28"
                    onClick={() => toggleProduct(product.productId)}
                  >
                    Remove
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-28"
                    onClick={() => toggleProduct(product.productId)}
                  >
                    Add
                  </Button>
                )
              }
            />
          );
        })}
      </section>
    </>
  );
}
