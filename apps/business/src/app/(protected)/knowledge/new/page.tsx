'use client';

import type { SubmitEventHandler } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import { KnowledgeForm } from '@/components/knowledge/knowledge-form';
import { KnowledgeHeader } from '@/components/knowledge/knowledge-header';

export default function CreateKnowledgeArticlePage() {
  const router = useRouter();

  const handleCancel = () => {
    router.push('/knowledge');
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
  };

  return (
    <div className="flex min-h-full flex-col bg-surface-subtle">
      <KnowledgeHeader variant="create" />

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
              Add Knowledge Article
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Create an article to provide useful information and guidance for
              customer inquiries.
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <KnowledgeForm
              mode="create"
              onCancel={handleCancel}
              onSubmit={handleSubmit}
            />
          </Card>
        </section>
      </main>
    </div>
  );
}
