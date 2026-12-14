'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button, ProductRowCard, SmallBadge } from '@intellisupport/ui';
import type {
  BusinessSampleActionResult,
  BusinessSampleProduct,
} from '@/services/samples/types';

const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

interface SampleProductListProps {
  products: BusinessSampleProduct[];
  onAddSampleProduct: (
    sampleKey: string,
  ) => Promise<BusinessSampleActionResult>;
  onAddAllSampleProducts: () => Promise<BusinessSampleActionResult>;
  onRemoveSampleProduct: (
    sampleKey: string,
  ) => Promise<BusinessSampleActionResult>;
  onRemoveAllSampleProducts: () => Promise<BusinessSampleActionResult>;
}

export function SampleProductList({
  products,
  onAddSampleProduct,
  onAddAllSampleProducts,
  onRemoveSampleProduct,
  onRemoveAllSampleProducts,
}: SampleProductListProps) {
  const router = useRouter();
  const [pendingActions, setPendingActions] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');

  const allAdded =
    products.length > 0 && products.every((product) => product.added);
  const noneAdded = products.every((product) => !product.added);

  const handleMutation = async (
    actionKey: string,
    action: () => Promise<BusinessSampleActionResult>,
    fallbackMessage: string,
  ) => {
    if (pendingActions.has(actionKey)) {
      return;
    }

    setError('');
    setPendingActions((current) => new Set(current).add(actionKey));

    try {
      const result = await action();

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.refresh();
    } catch {
      setError(fallbackMessage);
    } finally {
      setPendingActions((current) => {
        const next = new Set(current);
        next.delete(actionKey);
        return next;
      });
    }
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
            disabled={noneAdded || pendingActions.has('remove-all')}
            onClick={() =>
              void handleMutation(
                'remove-all',
                onRemoveAllSampleProducts,
                'Unable to remove sample products. Please try again.',
              )
            }
          >
            {pendingActions.has('remove-all') ? 'Removing...' : 'Remove All'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={allAdded || pendingActions.has('add-all')}
            onClick={() =>
              void handleMutation(
                'add-all',
                onAddAllSampleProducts,
                'Unable to add sample products. Please try again.',
              )
            }
          >
            {pendingActions.has('add-all') ? 'Adding...' : 'Add All'}
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-feedback-danger-strong">
          {error}
        </p>
      )}

      <section
        aria-label="Sample products"
        className="mt-6 flex flex-col gap-4"
      >
        {products.map((product) => {
          const addActionKey = `add:${product.sampleKey}`;
          const removeActionKey = `remove:${product.sampleKey}`;

          return (
            <ProductRowCard
              key={product.sampleKey}
              image={
                <Image
                  src="/sample-items/sp_camera.jpg"
                  alt={product.title}
                  fill
                  sizes="(max-width: 639px) 100vw, 80px"
                  className="object-cover"
                />
              }
              category={product.category}
              provider={product.provider}
              title={product.title}
              startingPrice={phpFormatter.format(product.price)}
              billingPeriod={product.billingPeriod}
              status={
                product.added ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                    <Check size={12} aria-hidden="true" />
                    Added
                  </span>
                ) : (
                  <SmallBadge variant="muted">Not added</SmallBadge>
                )
              }
              actions={
                product.added ? (
                  <Button
                    variant="danger-soft"
                    size="sm"
                    className="w-28"
                    disabled={pendingActions.has(removeActionKey)}
                    onClick={() =>
                      void handleMutation(
                        removeActionKey,
                        () => onRemoveSampleProduct(product.sampleKey),
                        'Unable to remove the sample product. Please try again.',
                      )
                    }
                  >
                    {pendingActions.has(removeActionKey)
                      ? 'Removing...'
                      : 'Remove'}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-28"
                    disabled={pendingActions.has(addActionKey)}
                    onClick={() =>
                      void handleMutation(
                        addActionKey,
                        () => onAddSampleProduct(product.sampleKey),
                        'Unable to add the sample product. Please try again.',
                      )
                    }
                  >
                    {pendingActions.has(addActionKey) ? 'Adding...' : 'Add'}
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
