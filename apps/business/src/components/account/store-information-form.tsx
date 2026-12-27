'use client';

import { useState, type FormEvent } from 'react';
import { Store } from 'lucide-react';

import {
  Button,
  Card,
  ErrorMessage,
  Input,
  SuccessMessage,
} from '@intellisupport/ui';
import { Textarea } from '@/components/textarea';

export interface StoreInformationFormProps {
  username: string;
  accountCreatedAt: string;
  storeName: string;
  storeUrl: string;
  description: string;
  successMessage?: string;
  onUpdateStoreInformation: (
    storeName: string,
    description: string,
  ) => Promise<void>;
}

export function StoreInformationForm({
  username,
  accountCreatedAt,
  storeName,
  storeUrl,
  description,
  successMessage,
  onUpdateStoreInformation,
}: StoreInformationFormProps) {
  const [storeNameDraft, setStoreNameDraft] = useState(storeName);
  const [descriptionDraft, setDescriptionDraft] = useState(description);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const updatedStoreName = storeNameDraft.trim();
    const updatedDescription = descriptionDraft.trim();

    if (!updatedStoreName || !updatedDescription || isSaving) {
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      await onUpdateStoreInformation(updatedStoreName, updatedDescription);

      setStoreNameDraft(updatedStoreName);
      setDescriptionDraft(updatedDescription);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update store information. Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card
      variant="panel"
      className="h-full p-5 md:p-6"
      aria-labelledby="store-information-heading"
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
          <Store size={19} aria-hidden="true" />
        </span>
        <div>
          <h2
            id="store-information-heading"
            className="text-base font-semibold text-text-primary"
          >
            Store Information
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            Your public business profile and store identity.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Username" name="username" value={username} readOnly />
          <Input
            label="Date Account Created"
            name="accountCreatedAt"
            value={accountCreatedAt}
            readOnly
          />
          <Input
            label="Store Name"
            name="storeName"
            value={storeNameDraft}
            onChange={(event) => setStoreNameDraft(event.target.value)}
            required
          />
          <Input
            label="Store URL / Slug"
            name="storeUrl"
            value={storeUrl}
            readOnly
          />
          <Textarea
            label="Description"
            name="description"
            value={descriptionDraft}
            onChange={(event) => setDescriptionDraft(event.target.value)}
            rows={3}
            required
            containerClassName="sm:col-span-2"
          />
        </div>

        <ErrorMessage message={error} variant="inline" />
        <SuccessMessage message={successMessage} />

        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={isSaving}>
            {isSaving ? 'Updating...' : 'Update Store Settings'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
