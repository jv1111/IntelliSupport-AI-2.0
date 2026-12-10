'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Pencil, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  SmallBadge,
} from '@intellisupport/ui';

import type { BotChatReplyProduct } from '@/sample/bot-manager';

interface BotChatReplyTableProps {
  products: readonly BotChatReplyProduct[];
  onAdd: () => void;
  onEdit: (product: BotChatReplyProduct) => void;
  onDelete: (product: BotChatReplyProduct) => void;
}

export function BotChatReplyTable({
  products,
  onAdd,
  onEdit,
  onDelete,
}: BotChatReplyTableProps) {
  const [productToDelete, setProductToDelete] =
    useState<BotChatReplyProduct | null>(null);

  const handleDeleteConfirm = () => {
    if (productToDelete) onDelete(productToDelete);
    setProductToDelete(null);
  };

  return (
    <section aria-labelledby="instant-chat-replies-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2
            id="instant-chat-replies-heading"
            className="text-sm font-semibold text-text-primary"
          >
            Product Instant Chat Replies
          </h2>
          <SmallBadge
            variant="muted"
            className="rounded-md px-1.5 py-0.5 text-3xs"
          >
            {products.length} products
          </SmallBadge>
        </div>

        <Button
          size="sm"
          onClick={onAdd}
          className="h-8 rounded-lg px-3 text-xs"
        >
          Add Instant Chat Reply
        </Button>
      </div>

      <Card
        variant="compact"
        role="region"
        aria-label="Product instant chat replies"
        className="overflow-hidden rounded-xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="h-9 border-b border-border">
                {['Product', 'Messages', 'Last Updated', 'Actions'].map(
                  (header) => (
                    <th
                      key={header}
                      scope="col"
                      className={[
                        'px-4 text-3xs font-semibold tracking-wide text-text-muted uppercase',
                        header === 'Actions' ? 'text-right' : '',
                      ].join(' ')}
                    >
                      {header}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {products.map((product) => {
                return (
                  <tr
                    key={product.id}
                    className="h-18 border-b border-border-subtle last:border-b-0"
                  >
                    <td className="px-4">
                      <div className="flex items-center gap-3">
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                          <Image
                            src={product.imageSrc}
                            alt=""
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-text-primary">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-2xs text-text-muted">
                            {product.provider}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4">
                      <p className="text-xs font-medium text-text-primary">
                        {product.messages} messages
                      </p>
                      <p className="mt-0.5 text-3xs text-text-muted">
                        Total template reply
                      </p>
                    </td>

                    <td className="px-4 text-xs text-text-secondary">
                      {product.updatedAt}
                    </td>

                    <td className="px-4">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="text"
                          size="sm"
                          className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => onEdit(product)}
                        >
                          <Pencil size={13} aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="danger-text"
                          size="sm"
                          className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => setProductToDelete(product)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <DeleteConfirmationModal
        open={productToDelete !== null}
        itemName={productToDelete?.name ?? ''}
        itemType="instant chat replies"
        warningMessage="This will permanently delete all instant chat replies for this product."
        confirmLabel="Delete replies"
        onConfirm={handleDeleteConfirm}
        onClose={() => setProductToDelete(null)}
      />
    </section>
  );
}
