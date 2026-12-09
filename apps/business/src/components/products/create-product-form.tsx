'use client';

import { useState, type DragEvent, type SubmitEventHandler } from 'react';
import { ImagePlus } from 'lucide-react';

import { Button, ComboboxInput, Divider, Input } from '@intellisupport/ui';

import { businessOrganizations } from '@/sample/organizations';

export interface CreateProductFormProps {
  onCancel: () => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
}

const requiredLabel = (
  <span className="text-xs font-medium text-feedback-danger-strong">
    * Required
  </span>
);

export function CreateProductForm({
  onCancel,
  onSubmit,
}: CreateProductFormProps) {
  const [organization, setOrganization] = useState('');
  const [imageName, setImageName] = useState('');

  const handleImageDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setImageName(event.dataTransfer.files.item(0)?.name ?? '');
  };

  return (
    <form onSubmit={onSubmit}>
      <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
        <div className="space-y-5">
          <Input
            name="productName"
            label="Product Name"
            labelAction={requiredLabel}
            placeholder="e.g., CloudScale Enterprise Cluster"
            helperText="The primary public name of the product."
            size="sm"
            required
          />

          <Input
            name="sku"
            label="Model / SKU"
            labelAction={
              <span className="text-xs font-medium text-text-muted">
                Optional
              </span>
            }
            placeholder="e.g., CS-ENT-K8S-01"
            size="sm"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="productImage"
              className="text-compact font-semibold text-text-label"
            >
              Product Image
            </label>
            <span className="text-xs font-medium text-text-muted">
              Optional
            </span>
          </div>
          <label
            htmlFor="productImage"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleImageDrop}
            className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle px-4 py-5 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-500/30 hover:border-brand-400 hover:bg-brand-50/40"
          >
            <input
              id="productImage"
              name="productImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) =>
                setImageName(event.currentTarget.files?.[0]?.name ?? '')
              }
            />
            <ImagePlus
              size={28}
              aria-hidden="true"
              className="mb-2 text-text-subtle"
            />
            {imageName ? (
              <span className="max-w-full truncate text-sm font-medium text-text-primary">
                {imageName}
              </span>
            ) : (
              <span className="text-sm text-text-secondary">
                Drag and drop your product image here, or{' '}
                <span className="font-medium text-brand-600">browse</span>
              </span>
            )}
            <span className="mt-1 text-xs text-text-muted">
              Supports JPG, PNG, WEBP
            </span>
          </label>
        </div>

        <div className="md:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="description"
              className="text-compact font-semibold text-text-label"
            >
              Description
            </label>
            {requiredLabel}
          </div>
          <textarea
            id="description"
            name="description"
            required
            rows={5}
            placeholder="Provide a comprehensive description of the product, its features, or specifications..."
            className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2.5 text-sm leading-5 text-text-primary transition-[border-color,box-shadow] outline-none placeholder:text-text-subtle focus:border-brand-500 focus:shadow-focus"
          />
        </div>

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

      <Divider className="my-5" />

      <div className="flex justify-end gap-3">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" type="submit">
          Create Product
        </Button>
      </div>
    </form>
  );
}
