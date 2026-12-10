import {
  BusinessHeader,
  type BusinessHeaderBreadcrumb,
} from '@/components/shared/business-header';

export type KnowledgeHeaderVariant = 'list' | 'create' | 'edit';

export interface KnowledgeHeaderProps {
  variant?: KnowledgeHeaderVariant;
  articleTitle?: string;
}

export function KnowledgeHeader({
  variant = 'list',
  articleTitle,
}: KnowledgeHeaderProps) {
  const isListPage = variant === 'list';
  const isEditPage = variant === 'edit';

  const breadcrumbs: BusinessHeaderBreadcrumb[] = isListPage
    ? [
        {
          label: 'Knowledge',
          current: true,
          emphasized: true,
        },
      ]
    : [
        {
          label: 'Knowledge',
          href: '/knowledge',
        },
        {
          label: isEditPage ? 'Edit Article' : 'Add Article',
          current: !(isEditPage && articleTitle),
          emphasized: true,
        },
        ...(isEditPage && articleTitle
          ? [
              {
                label: articleTitle,
                current: true,
                emphasized: true,
                truncate: true,
              },
            ]
          : []),
      ];

  return <BusinessHeader breadcrumbs={breadcrumbs} />;
}
