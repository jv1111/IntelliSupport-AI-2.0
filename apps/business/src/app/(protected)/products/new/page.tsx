'use client';

import { useRouter } from 'next/navigation';
import type { SubmitEvent } from 'react';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { CreateProductForm } from '@/components/products/create-product-form';
import { ProductHeader } from '@/components/products/product-header';

export default function CreateProductPage() {
  const router = useRouter();

  const handleCancel = () => router.push('/products');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <ProductHeader variant="create" />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={handleCancel}
        >
          Back to Products
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <section
          aria-labelledby="create-product-title"
          className="mx-auto w-full max-w-4xl"
        >
          <div className="mb-5">
            <h1
              id="create-product-title"
              className="text-2xl font-bold tracking-tight text-text-primary"
            >
              Add New Product
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Fill in the details below to add a new product to your store.
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <CreateProductForm
              onCancel={handleCancel}
              onSubmit={handleSubmit}
            />
          </Card>
        </section>
      </div>
    </div>
  );
}
