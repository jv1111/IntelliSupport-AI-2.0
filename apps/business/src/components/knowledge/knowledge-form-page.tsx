'use client';

import { useState, type SubmitEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import {
  KnowledgeForm,
  type KnowledgeFormValues,
} from '@/components/knowledge/knowledge-form';
import { KnowledgeHeader } from '@/components/knowledge/knowledge-header';
import type {
  BusinessKnowledgeArticle,
  BusinessKnowledgeArticleInput,
} from '@/services/knowledge/types';

type KnowledgeFormSubmitResult =
  | { success: true; article: BusinessKnowledgeArticle }
  | { success: false; message: string };

export interface KnowledgeFormPageProps {
  mode: 'create' | 'edit';
  products: { id: string; name: string }[];
  initialValues?: KnowledgeFormValues;
  onSubmitArticle: (
    input: BusinessKnowledgeArticleInput,
  ) => Promise<KnowledgeFormSubmitResult>;
}

export function KnowledgeFormPage({
  mode,
  products,
  initialValues,
  onSubmitArticle,
}: KnowledgeFormPageProps) {
  const router = useRouter();
  const isEdit = mode === 'edit';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [formKey, setFormKey] = useState(0);

  const handleCancel = () => router.push('/knowledge');

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const productId = String(formData.get('productId') ?? '').trim();
      const result = await onSubmitArticle({
        title: String(formData.get('title') ?? ''),
        topic: String(formData.get('topic') ?? ''),
        content: String(formData.get('content') ?? ''),
        productId: productId || null,
      });

      if (!result.success) {
        setSubmitError(result.message);
        return;
      }

      if (mode === 'create') {
        setFormKey((current) => current + 1);
      }

      router.replace('/knowledge');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to save the knowledge article. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <KnowledgeHeader
        variant={isEdit ? 'edit' : 'create'}
        articleTitle={initialValues?.title}
      />

      <div className="ui-divider-border-b bg-surface px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft size={14} />}
          onClick={handleCancel}
        >
          Back to Knowledge
        </Button>
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <section
          aria-labelledby="knowledge-form-title"
          className="mx-auto w-full max-w-4xl"
        >
          <div className="mb-5">
            <h1
              id="knowledge-form-title"
              className="text-2xl font-bold tracking-tight text-text-primary"
            >
              {isEdit ? 'Edit Knowledge Article' : 'Add Knowledge Article'}
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              {isEdit
                ? 'Update the article details and content below.'
                : 'Create an article to provide useful information and guidance for customer inquiries.'}
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <KnowledgeForm
              key={formKey}
              mode={mode}
              initialValues={initialValues}
              products={products}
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
      </main>
    </div>
  );
}
