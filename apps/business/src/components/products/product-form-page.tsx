'use client';

import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import {
  ProductForm,
  type ProductFormValues,
} from '@/components/products/product-form';
import { ProductHeader } from '@/components/products/product-header';
import type { BusinessProductInput } from '@/services/products/types';

type ProductFormSubmitResult =
  { success: true } | { success: false; message: string };

export interface ProductFormPageProps {
  mode: 'create' | 'edit';
  initialValues?: ProductFormValues;
  onSubmitProduct: (
    input: BusinessProductInput,
  ) => Promise<ProductFormSubmitResult>;
}

export function ProductFormPage({
  mode,
  initialValues,
  onSubmitProduct,
}: ProductFormPageProps) {
  const router = useRouter();
  const isEdit = mode === 'edit';
  const productName = initialValues?.productName;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleCancel = () => router.push('/products');

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const input = {
      name: String(formData.get('productName') ?? ''),
      sku: String(formData.get('sku') ?? ''),
      description: String(formData.get('description') ?? ''),
      organization: String(formData.get('organization') ?? ''),
    };

    const result = await onSubmitProduct(input);

    setIsSubmitting(false);

    if (!result.success) {
      setSubmitError(result.message);
      return;
    }

    router.replace('/products');
  };

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <ProductHeader
        variant={isEdit ? 'edit' : 'create'}
        productName={isEdit ? productName : undefined}
      />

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
          aria-labelledby="product-form-title"
          className="mx-auto w-full max-w-4xl"
        >
          <div className="mb-5">
            <h1
              id="product-form-title"
              className="text-2xl font-bold tracking-tight text-text-primary"
            >
              {isEdit ? `Edit Product: ${productName}` : 'Add New Product'}
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              {isEdit
                ? `Update the details below for ${productName}.`
                : 'Fill in the details below to add a new product to your store.'}
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <ProductForm
              mode={mode}
              initialValues={initialValues}
              onCancel={handleCancel}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
            />
            {submitError && (
              <p
                role="alert"
                className="mt-4 text-sm text-feedback-danger-strong"
              >
                {submitError}
              </p>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
