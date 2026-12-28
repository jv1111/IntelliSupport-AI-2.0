'use client';

import { useState, type ReactNode } from 'react';
import { Eye, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  Divider,
  Badge,
} from '@intellisupport/ui';

export type DeleteProductResult =
  { success: true } | { success: false; message: string };

export interface BusinessProductCardProps {
  productId: string;
  isSample: boolean;
  image: ReactNode;
  category: string;
  provider: string;
  title: string;
  description: string;
  startingPrice: string;
  billingPeriod: string;
  inquiryCount: number;
  needsUpdateReason?: string;
  onViewClick?: () => void;
  onEditClick?: () => void;
  onDeleteClick?: () => Promise<DeleteProductResult>;
}

export function BusinessProductCard({
  productId,
  isSample,
  image,
  category,
  provider,
  title,
  description,
  startingPrice,
  billingPeriod,
  inquiryCount,
  needsUpdateReason,
  onViewClick,
  onEditClick,
  onDeleteClick,
}: BusinessProductCardProps) {
  const router = useRouter();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const handleEditClick =
    onEditClick ?? (() => router.push(`/products/${productId}/edit`));
  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteError('');
  };
  const handleDeleteConfirm = async () => {
    if (!onDeleteClick || isDeleting) return;

    setIsDeleting(true);
    setDeleteError('');

    try {
      const result = await onDeleteClick();

      if (result.success) {
        setDeleteModalOpen(false);
      } else {
        setDeleteError(result.message);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <article className="h-full">
      <Card variant="compact" className="flex h-full flex-col">
        <div className="relative aspect-16/10 overflow-hidden rounded-t-2xl bg-surface-muted">
          {image}
          {needsUpdateReason && (
            <Badge
              size="small"
              variant="warning"
              className="absolute top-4 left-4 shadow-sm"
            >
              Needs update: {needsUpdateReason}
            </Badge>
          )}
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <Badge size="small" variant="muted">
              {category}
            </Badge>
            <span
              aria-hidden="true"
              className="size-1 shrink-0 rounded-full bg-text-subtle"
            />
            <span className="truncate text-text-secondary">{provider}</span>
          </div>

          <h2 className="mt-3 line-clamp-2 min-h-12 text-base leading-6 font-semibold text-text-primary">
            {title}
          </h2>

          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-text-secondary">
            {description}
          </p>

          <p className="mt-3 flex items-center gap-1.5 text-xs text-text-secondary">
            <MessageSquare
              size={14}
              aria-hidden="true"
              className="text-text-subtle"
            />
            <span className="font-semibold text-text-primary">
              {inquiryCount.toLocaleString('en-US')}
            </span>
            total inquiries
          </p>

          <div className="mt-auto pt-5">
            <Divider className="mb-4" />

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-text-muted">Price</p>
                <p className="mt-0.5 text-sm leading-5 font-normal whitespace-nowrap text-text-secondary">
                  {startingPrice} <span>{billingPeriod}</span>
                </p>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="muted"
                  size="sm"
                  leftIcon={<Eye size={14} />}
                  onClick={onViewClick}
                >
                  View
                </Button>
                {!isSample && (
                  <>
                    <Button
                      type="button"
                      variant="soft"
                      size="sm"
                      rightIcon={<Pencil size={14} />}
                      onClick={handleEditClick}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="danger-soft"
                      size="icon"
                      aria-label={`Delete ${title}`}
                      onClick={() => setDeleteModalOpen(true)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <DeleteConfirmationModal
        open={deleteModalOpen}
        itemName={title}
        itemType="product"
        warningMessage="This will permanently delete this product and its associated information."
        confirmLabel="Delete product"
        isLoading={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleDeleteConfirm}
        onClose={closeDeleteModal}
      />
    </article>
  );
}
