'use client';

import type { SubmitEventHandler } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

import {
  KnowledgeForm,
  type KnowledgeFormValues,
} from '@/components/knowledge/knowledge-form';
import { KnowledgeHeader } from '@/components/knowledge/knowledge-header';
import { getBusinessKnowledgeArticle } from '@/sample/knowledge';

export default function EditKnowledgeArticlePage() {
  const params = useParams<{ articleId: string }>();
  const router = useRouter();

  const article = getBusinessKnowledgeArticle(params.articleId);

  const handleCancel = () => {
    router.push('/knowledge');
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
  };

  if (!article) {
    return (
      <div className="flex h-full flex-col bg-surface-subtle">
        <KnowledgeHeader variant="edit" />

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-10">
          <Card
            variant="panel"
            className="w-full max-w-lg px-6 py-10 text-center"
          >
            <h1 className="text-lg font-semibold text-text-primary">
              Article Not Found
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              The requested knowledge article could not be found.
            </p>

            <Button
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={handleCancel}
            >
              Back to Knowledge
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  const initialValues: KnowledgeFormValues = {
    title: article.title,
    group: article.group,
    productName: article.productName,
    topic: article.topic,
    content: article.content,
  };

  return (
    <div className="flex h-full flex-col bg-surface-subtle">
      <KnowledgeHeader variant="edit" articleTitle={article.title} />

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
              Edit Knowledge Article
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Update the article details and content below.
            </p>
          </div>

          <Card variant="panel" className="p-5 md:p-6">
            <KnowledgeForm
              mode="edit"
              initialValues={initialValues}
              onCancel={handleCancel}
              onSubmit={handleSubmit}
            />
          </Card>
        </section>
      </main>
    </div>
  );
}
