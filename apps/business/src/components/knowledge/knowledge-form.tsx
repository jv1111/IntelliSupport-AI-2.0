'use client';

import { useState, type SubmitEventHandler } from 'react';

import { ComboboxInput, Input, Select } from '@intellisupport/ui';

import { Textarea } from '@/components/textarea';
import {
  FormActions,
  OptionalFieldLabel,
  RequiredFieldLabel,
} from '@/components/shared/form-primitives';
import {
  businessKnowledgeProducts,
  type KnowledgeArticleGroup,
} from '@/sample/knowledge';

export interface KnowledgeFormValues {
  title: string;
  group: KnowledgeArticleGroup;
  productName: string;
  topic: string;
  content: string;
}

export type KnowledgeFormMode = 'create' | 'edit';

export interface KnowledgeFormProps {
  mode: KnowledgeFormMode;
  initialValues?: KnowledgeFormValues;
  onCancel: () => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
}

const ARTICLE_GROUP_OPTIONS = [
  { value: 'generic', label: 'Generic / Store Policy' },
  { value: 'specific', label: 'Specific Guidance' },
] as const;

export function KnowledgeForm({
  mode,
  initialValues,
  onCancel,
  onSubmit,
}: KnowledgeFormProps) {
  const [group, setGroup] = useState<KnowledgeArticleGroup>(
    initialValues?.group ?? 'generic',
  );

  const [productName, setProductName] = useState(
    initialValues?.productName ?? businessKnowledgeProducts[0].value,
  );

  const handleGroupChange = (value: KnowledgeArticleGroup) => {
    setGroup(value);

    if (value === 'generic') {
      setProductName('');
    } else {
      setProductName(businessKnowledgeProducts[0].value);
    }
  };

  const handleProductChange = (value: string) => {
    setProductName(value);
  };

  return (
    <form onSubmit={onSubmit}>
      <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Input
            name="title"
            label="Article Title"
            labelAction={<RequiredFieldLabel />}
            placeholder="Enter a descriptive article title"
            helperText="Use a clear title that helps identify the information."
            size="sm"
            defaultValue={initialValues?.title}
            required
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="text-compact font-semibold text-text-label">
              Article Type
            </label>
            <RequiredFieldLabel />
          </div>

          <Select
            ariaLabel="Article type"
            options={ARTICLE_GROUP_OPTIONS}
            value={group}
            onValueChange={handleGroupChange}
          />

          <input type="hidden" name="group" value={group} />

          <p className="mt-1.5 text-xs text-text-muted">
            Choose whether this article applies to the entire store or a
            specific product.
          </p>
        </div>

        <Input
          name="topic"
          label="Topic"
          labelAction={<OptionalFieldLabel />}
          placeholder="e.g., Troubleshooting, Installation, Returns"
          helperText="Optionally add a topic to categorize this article."
          size="sm"
          defaultValue={initialValues?.topic}
        />

        {group === 'specific' ? (
          <ComboboxInput
            name="productName"
            label="Product"
            labelAction={<RequiredFieldLabel />}
            placeholder="Search for a product"
            helperText="Select an existing product from the suggestions."
            variant="editable-search"
            invalidOptionMessage="Product not found. Select an existing product."
            required
            options={businessKnowledgeProducts}
            value={productName}
            onValueChange={handleProductChange}
            size="sm"
            containerClassName="md:col-span-2"
          />
        ) : (
          <input
            type="hidden"
            name="productName"
            value="Generic / Store Policy"
          />
        )}

        <Textarea
          id="knowledge-content"
          name="content"
          label="Article Content"
          labelAction={<RequiredFieldLabel />}
          containerClassName="md:col-span-2"
          rows={8}
          required
          defaultValue={initialValues?.content}
          placeholder="Write the knowledge article content here. Include relevant instructions, explanations, or troubleshooting steps..."
          helperText="Provide clear and helpful information that can be used to answer customer inquiries."
        />
      </div>

      <FormActions
        onCancel={onCancel}
        submitLabel={mode === 'create' ? 'Create Article' : 'Save Changes'}
      />
    </form>
  );
}
