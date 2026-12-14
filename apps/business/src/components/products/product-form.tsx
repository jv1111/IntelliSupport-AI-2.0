'use client';

import Image from 'next/image';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type SubmitEventHandler,
} from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';

import { Button, ComboboxInput, Input } from '@intellisupport/ui';

import { Textarea } from '@/components/textarea';
import {
  FormActions,
  OptionalFieldLabel,
  RequiredFieldLabel,
} from '@/components/shared/form-primitives';
import { businessOrganizations } from '@/sample/organizations';

export interface ProductFormValues {
  productName: string;
  sku: string;
  price: string;
  description: string;
  organization: string;
  imageSrc?: string;
  imageName?: string;
  imageSize?: string;
}

export type ProductFormMode = 'create' | 'edit';

export interface ProductFormProps {
  mode: ProductFormMode;
  initialValues?: ProductFormValues;
  onCancel: () => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  isSubmitting?: boolean;
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProductForm({
  mode,
  initialValues,
  onCancel,
  onSubmit,
  isSubmitting = false,
}: ProductFormProps) {
  const imageInputId = `product-image-${useId().replaceAll(':', '')}`;
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [organization, setOrganization] = useState(
    initialValues?.organization ?? '',
  );
  const [imagePreview, setImagePreview] = useState(
    initialValues?.imageSrc ?? '',
  );
  const [imageName, setImageName] = useState(initialValues?.imageName ?? '');
  const [imageSize, setImageSize] = useState(initialValues?.imageSize ?? '');
  const [imageRemoved, setImageRemoved] = useState(false);

  useEffect(
    () => () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    },
    [imagePreview],
  );

  const handleImageFile = (file?: File) => {
    if (!file) {
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setImageName(file.name);
    setImageSize(formatFileSize(file.size));
    setImageRemoved(false);
  };

  const handleImageDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();

    const file = event.dataTransfer.files.item(0);

    if (!file) {
      return;
    }

    const transfer = new DataTransfer();
    transfer.items.add(file);

    if (imageInputRef.current) {
      imageInputRef.current.files = transfer.files;
    }

    handleImageFile(file);
  };

  const handleImageRemove = () => {
    setImagePreview('');
    setImageName('');
    setImageSize('');
    setImageRemoved(true);

    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <input
        ref={imageInputRef}
        id={imageInputId}
        name="productImage"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => handleImageFile(event.currentTarget.files?.[0])}
      />

      <input
        type="hidden"
        name="removeProductImage"
        value={imageRemoved ? 'true' : 'false'}
      />

      <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
        <div className="space-y-5">
          <Input
            name="productName"
            label="Product Name"
            labelAction={<RequiredFieldLabel />}
            placeholder="e.g., CloudScale Enterprise Cluster"
            helperText="The primary public name of the product."
            size="sm"
            defaultValue={initialValues?.productName}
            required
          />

          <Input
            name="sku"
            label="Model / SKU"
            labelAction={<OptionalFieldLabel />}
            placeholder="e.g., CS-ENT-K8S-01"
            size="sm"
            defaultValue={initialValues?.sku}
          />

          <Input
            name="price"
            label="Price (PHP)"
            labelAction={<OptionalFieldLabel />}
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
            placeholder="e.g., 490.00"
            helperText="Enter the price in Philippine pesos. Leave blank if the price is not set."
            size="sm"
            defaultValue={initialValues?.price}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor={imageInputId}
              className="text-compact font-semibold text-text-label"
            >
              Product Image
            </label>
            <OptionalFieldLabel />
          </div>

          {imagePreview ? (
            <div className="flex min-h-36 items-center gap-3 rounded-xl border border-border bg-surface-subtle p-3">
              <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                <Image
                  src={imagePreview}
                  alt={imageName || 'Product image'}
                  fill
                  sizes="112px"
                  unoptimized
                  className="object-cover"
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <p className="max-w-full truncate text-sm font-semibold text-text-primary">
                  {imageName || 'Product image'}
                </p>

                {imageSize && (
                  <p className="text-xs text-text-secondary">{imageSize}</p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw size={14} />}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    Replace Image
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 size={14} />}
                    className="text-feedback-danger-strong"
                    onClick={handleImageRemove}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <label
              htmlFor={imageInputId}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleImageDrop}
              className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle px-4 py-5 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-500/30 hover:border-brand-400 hover:bg-brand-50/40"
            >
              <ImagePlus
                size={28}
                aria-hidden="true"
                className="mb-2 text-text-subtle"
              />

              <span className="text-sm text-text-secondary">
                Drag and drop your product image here, or{' '}
                <span className="font-medium text-brand-600">browse</span>
              </span>

              <span className="mt-1 text-xs text-text-muted">
                Supports JPG, PNG, WEBP up to 5 MB
              </span>
            </label>
          )}
        </div>

        <Textarea
          id="description"
          name="description"
          label="Description"
          labelAction={<RequiredFieldLabel />}
          containerClassName="md:col-span-2"
          required
          rows={6}
          defaultValue={initialValues?.description}
          placeholder="Provide a comprehensive description of the product, its features, or specifications..."
        />

        <div className="md:col-span-2">
          <ComboboxInput
            name="organization"
            label="Organization"
            placeholder="Select or type an organization (e.g., Stratos Systems)"
            options={businessOrganizations}
            value={organization}
            onValueChange={setOrganization}
            size="sm"
          />
        </div>
      </div>

      <FormActions
        onCancel={onCancel}
        submitLabel={mode === 'create' ? 'Create Product' : 'Save Changes'}
        isSubmitting={isSubmitting}
      />
    </form>
  );
}
