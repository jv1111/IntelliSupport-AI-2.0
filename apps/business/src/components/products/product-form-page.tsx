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
import type {
  BusinessProduct,
  BusinessProductInput,
} from '@/services/products/types';

type ProductFormSubmitResult =
  | { success: true; product: BusinessProduct }
  | { success: false; message: string };

export interface ProductFormPageProps {
  mode: 'create' | 'edit';
  initialValues?: ProductFormValues;
  onSubmitProduct: (
    input: BusinessProductInput,
  ) => Promise<ProductFormSubmitResult>;
  onDeleteProduct: (
    id: string,
  ) => Promise<{ success: true } | { success: false; message: string }>;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

async function getImageRequestError(response: Response) {
  const payload = (await response.json().catch(() => null)) as {
    message?: string | string[];
  } | null;

  if (Array.isArray(payload?.message)) {
    return payload.message.join(' ');
  }

  return (
    payload?.message ?? 'Unable to save the product image. Please try again.'
  );
}

export function ProductFormPage({
  mode,
  initialValues,
  onSubmitProduct,
  onDeleteProduct,
}: ProductFormPageProps) {
  const router = useRouter();
  const isEdit = mode === 'edit';
  const productName = initialValues?.productName;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [formKey, setFormKey] = useState(0);

  const handleCancel = () => router.push('/products');

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');

    const formData = new FormData(event.currentTarget);
    const priceValue = String(formData.get('price') ?? '').trim();
    const imageFile = formData.get('productImage');
    const removeImage = formData.get('removeProductImage') === 'true';

    if (imageFile instanceof File && imageFile.size > 0) {
      if (imageFile.size > MAX_IMAGE_SIZE) {
        setSubmitError('Product images must not exceed 5 MB.');
        return;
      }

      if (!ALLOWED_IMAGE_TYPES.includes(imageFile.type)) {
        setSubmitError('Only JPG, PNG, and WEBP images are supported.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const input = {
        name: String(formData.get('productName') ?? ''),
        sku: String(formData.get('sku') ?? ''),
        description: String(formData.get('description') ?? ''),
        price: priceValue === '' ? null : Number(priceValue),
        organization: String(formData.get('organization') ?? ''),
      };

      const result = await onSubmitProduct(input);

      if (!result.success) {
        setSubmitError(result.message);
        return;
      }

      const hasNewImage = imageFile instanceof File && imageFile.size > 0;

      if (hasNewImage) {
        try {
          const uploadData = new FormData();
          uploadData.append('file', imageFile);

          const response = await fetch(
            `/api/products/${encodeURIComponent(result.product.id)}/image`,
            {
              method: 'POST',
              body: uploadData,
            },
          );

          if (!response.ok) {
            throw new Error(await getImageRequestError(response));
          }
        } catch (error) {
          if (!isEdit) {
            const rollback = await onDeleteProduct(result.product.id);

            if (!rollback.success) {
              setSubmitError(
                'The product was created, but its image upload failed. Please edit the product to retry the upload.',
              );
              router.replace('/products');
              return;
            }
          }

          throw error;
        }
      } else if (isEdit && removeImage) {
        const response = await fetch(
          `/api/products/${encodeURIComponent(result.product.id)}/image`,
          { method: 'DELETE' },
        );

        if (!response.ok) {
          throw new Error(await getImageRequestError(response));
        }
      }

      if (mode === 'create') {
        setFormKey((current) => current + 1);
      }

      router.replace('/products');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to save the product. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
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
              key={formKey}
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
