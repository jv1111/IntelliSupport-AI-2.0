'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  FilterTabs,
  SearchInput,
} from '@intellisupport/ui';

import type {
  BusinessKnowledgeArticle,
  KnowledgeArticleGroup,
} from '@/services/knowledge/types';
import { deleteBusinessKnowledgeArticle } from '@/services/knowledge/knowledge-actions';
import { KnowledgeHeader } from '@/components/knowledge/knowledge-header';
import {
  ArticleGroupTable,
  type ArticleGroup,
} from '@/components/knowledge/article-group-table';

type KnowledgeFilter = 'all' | KnowledgeArticleGroup;

const KNOWLEDGE_FILTERS = [
  { value: 'all', label: 'All Articles' },
  { value: 'generic', label: 'Generic / Store Policy' },
  { value: 'specific', label: 'Specific Guidance' },
] as const;

interface KnowledgeArticleListProps {
  articles: BusinessKnowledgeArticle[];
}

export function KnowledgeArticleList({ articles }: KnowledgeArticleListProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<KnowledgeFilter>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const [articleToDelete, setArticleToDelete] =
    useState<BusinessKnowledgeArticle | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const filteredArticles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return articles.filter((article) => {
      const group = article.productId === null ? 'generic' : 'specific';
      const matchesFilter = filter === 'all' || group === filter;

      const matchesQuery =
        query.length === 0 ||
        [
          article.title,
          article.productName ?? 'Generic / Store Policy',
          article.topic,
        ]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query);

      return matchesFilter && matchesQuery;
    });
  }, [articles, filter, search]);

  const groups = useMemo(() => {
    const grouped = new Map<string, ArticleGroup>();

    for (const article of filteredArticles) {
      const id = article.productId ?? 'generic';
      const label = article.productName ?? 'Generic / Store Policy';
      const existing = grouped.get(id);

      if (existing) {
        existing.articles.push(article);
      } else {
        grouped.set(id, {
          id,
          label,
          articles: [article],
        });
      }
    }

    return [...grouped.values()];
  }, [filteredArticles]);

  function toggleGroup(groupId: string) {
    setCollapsedGroups((previous) => {
      const next = new Set(previous);

      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }

      return next;
    });
  }

  async function handleDeleteConfirm() {
    if (!articleToDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError('');

    try {
      const result = await deleteBusinessKnowledgeArticle(articleToDelete.id);

      if (!result.success) {
        setDeleteError(result.message);
        return;
      }

      setArticleToDelete(null);
      router.refresh();
    } catch {
      setDeleteError(
        'Unable to delete the knowledge article. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <KnowledgeHeader />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-subtle/40">
        <div className="px-6 pt-5 pb-4">
          <h1 className="text-lg font-semibold text-text-primary">Knowledge</h1>

          <p className="mt-0.5 text-sm text-text-secondary">
            Articles are grouped under Generic and each product. Selecting a
            group shows its articles.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SearchInput
              size="sm"
              aria-label="Search knowledge articles"
              placeholder="Search article titles or product names, or type Generic..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              containerClassName="min-w-56 flex-1 basis-64"
              className="text-xs"
            />

            <FilterTabs
              ariaLabel="Filter knowledge articles"
              options={KNOWLEDGE_FILTERS.map((option) => ({
                ...option,
                count: option.value === 'all' ? articles.length : undefined,
              }))}
              value={filter}
              onValueChange={setFilter}
              className="rounded-lg bg-transparent p-0"
            />

            <div className="ml-auto flex shrink-0 items-center gap-3">
              <span className="text-xs whitespace-nowrap text-text-muted">
                {filteredArticles.length} articles
              </span>

              <Button
                type="button"
                size="sm"
                className="h-9 rounded-lg px-3 text-xs"
                onClick={() => router.push('/knowledge/new')}
              >
                Create Article
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-3 px-6 pb-6">
          {deleteError && (
            <p role="alert" className="text-sm text-feedback-danger-strong">
              {deleteError}
            </p>
          )}

          {groups.length > 0 ? (
            groups.map((group) => (
              <ArticleGroupTable
                key={group.id}
                group={group}
                collapsed={collapsedGroups.has(group.id)}
                onToggle={() => toggleGroup(group.id)}
                onEditArticle={(article) =>
                  router.push(`/knowledge/${article.id}/edit`)
                }
                onDeleteArticle={setArticleToDelete}
              />
            ))
          ) : (
            <Card
              variant="compact"
              className="px-5 py-10 text-center text-sm text-text-secondary"
            >
              No articles match your search.
            </Card>
          )}
        </div>
      </main>

      <DeleteConfirmationModal
        open={articleToDelete !== null}
        itemName={articleToDelete?.title ?? ''}
        itemType="knowledge articles"
        warningMessage="This will permanently delete this knowledge article."
        confirmLabel="Delete article"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setArticleToDelete(null)}
      />
    </div>
  );
}
