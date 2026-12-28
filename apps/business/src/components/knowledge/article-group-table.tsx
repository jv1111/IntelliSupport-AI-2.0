'use client';

import { ChevronDown, FileText, Pencil, Trash2 } from 'lucide-react';

import { Button, Card, Badge, ToggleButton } from '@intellisupport/ui';

import type { BusinessKnowledgeArticle } from '@/services/knowledge/types';

export interface ArticleGroup {
  id: string;
  label: string;
  articles: BusinessKnowledgeArticle[];
}

interface ArticleGroupTableProps {
  group: ArticleGroup;
  collapsed: boolean;
  onToggle: () => void;
  onEditArticle?: (article: BusinessKnowledgeArticle) => void;
  onDeleteArticle: (article: BusinessKnowledgeArticle) => void;
}

export function ArticleGroupTable({
  group,
  collapsed,
  onToggle,
  onEditArticle,
  onDeleteArticle,
}: ArticleGroupTableProps) {
  return (
    <Card
      variant="compact"
      className="overflow-hidden rounded-xl"
      role="region"
      aria-label={`${group.label} articles`}
    >
      <ToggleButton
        variant="accordion"
        isToggled={!collapsed}
        onToggle={onToggle}
      >
        <span>{group.label}</span>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`text-text-muted transition-transform ${
            collapsed ? '-rotate-90' : ''
          }`}
        />
      </ToggleButton>

      {!collapsed && (
        <div className="overflow-x-auto border-t border-border-subtle">
          <table className="w-full min-w-190 border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="h-8 border-b border-border">
                <th
                  scope="col"
                  className="w-[38%] px-4 text-3xs font-semibold tracking-wide text-text-muted uppercase"
                >
                  Title
                </th>

                <th
                  scope="col"
                  className="w-[20%] px-3 text-3xs font-semibold tracking-wide text-text-muted uppercase"
                >
                  Product / Category
                </th>

                <th
                  scope="col"
                  className="w-[18%] px-3 text-3xs font-semibold tracking-wide text-text-muted uppercase"
                >
                  Topic
                </th>

                <th
                  scope="col"
                  className="w-[18%] px-3 text-right text-3xs font-semibold tracking-wide text-text-muted uppercase"
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {group.articles.map((article) => (
                <tr
                  key={article.id}
                  className="h-9.75 border-b border-border-subtle last:border-b-0"
                >
                  <td className="px-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText
                        size={15}
                        aria-hidden="true"
                        className="shrink-0 text-text-muted"
                      />

                      <span className="truncate text-xs font-medium text-text-primary">
                        {article.title}
                      </span>
                    </div>
                  </td>

                  <td className="px-3">
                    <Badge
                      size="small"
                      variant="muted"
                      className="max-w-full truncate border border-border bg-surface px-2 py-0.5 text-3xs text-text-label"
                    >
                      {article.productName ?? 'Generic / Store Policy'}
                    </Badge>
                  </td>

                  <td className="px-3">
                    <Badge
                      size="small"
                      variant="muted"
                      className="max-w-full truncate border border-border bg-surface px-2 py-0.5 text-3xs text-text-label"
                    >
                      {article.topic || '—'}
                    </Badge>
                  </td>

                  <td className="px-2">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="text"
                        size="sm"
                        className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                        aria-label={`Edit ${article.title}`}
                        onClick={() => onEditArticle?.(article)}
                      >
                        <Pencil size={13} aria-hidden="true" />
                        Edit Article
                      </Button>
                      <Button
                        type="button"
                        variant="danger-text"
                        size="sm"
                        className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                        aria-label={`Delete ${article.title}`}
                        onClick={() => onDeleteArticle(article)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Delete Article
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
