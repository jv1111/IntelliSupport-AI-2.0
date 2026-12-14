'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Pencil, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  SmallBadge,
} from '@intellisupport/ui';

import type { BusinessBotReplyConfiguration } from '@/services/bot-manager/types';

interface InstantChatReplyConfigurationTableProps {
  products: readonly BusinessBotReplyConfiguration[];
  onDelete: (
    id: string,
  ) => Promise<{ success: true } | { success: false; message: string }>;
}

export function InstantChatReplyConfigurationTable({
  products,
  onDelete,
}: InstantChatReplyConfigurationTableProps) {
  const router = useRouter();
  const [configurationToDelete, setConfigurationToDelete] =
    useState<BusinessBotReplyConfiguration | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const handleDeleteConfirm = async () => {
    if (!configurationToDelete) return;

    setDeleteError('');

    try {
      const result = await onDelete(configurationToDelete.id);

      if (result.success === false) {
        setDeleteError(result.message);
        return;
      }

      setConfigurationToDelete(null);
      router.refresh();
    } catch {
      setDeleteError(
        'Unable to delete the instant chat replies. Please try again.',
      );
    }
  };

  return (
    <section aria-labelledby="instant-chat-replies-heading">
      {deleteError && (
        <p role="alert" className="mb-4 text-sm text-feedback-danger-strong">
          {deleteError}
        </p>
      )}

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
          onClick={() => router.push('/bot-manager/editor')}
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
              {products.map((configuration) => (
                <tr
                  key={configuration.id}
                  className="h-18 border-b border-border-subtle last:border-b-0"
                >
                  <td className="px-4">
                    <div className="flex items-center gap-3">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                        <Image
                          src={
                            configuration.product.imageUrl ||
                            '/sample-items/sp_camera.jpg'
                          }
                          alt=""
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-text-primary">
                          {configuration.product.name}
                        </p>
                        <p className="mt-0.5 text-2xs text-text-muted">
                          {configuration.product.organization || '—'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4">
                    <p className="text-xs font-medium text-text-primary">
                      {configuration.messageCount} messages
                    </p>
                    <p className="mt-0.5 text-3xs text-text-muted">
                      Total template reply
                    </p>
                  </td>

                  <td className="px-4 text-xs text-text-secondary">
                    {new Date(configuration.updatedAt).toLocaleDateString()}
                  </td>

                  <td className="px-4">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="text"
                        size="sm"
                        className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                        aria-label={`Edit ${configuration.product.name}`}
                        onClick={() =>
                          router.push(
                            `/bot-manager/editor?configurationId=${encodeURIComponent(configuration.id)}`,
                          )
                        }
                      >
                        <Pencil size={13} aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger-text"
                        size="sm"
                        className="h-8 gap-1.5 rounded-lg px-2 text-2xs"
                        aria-label={`Delete ${configuration.product.name}`}
                        onClick={() => setConfigurationToDelete(configuration)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}

              {!products.length && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-xs text-text-muted"
                  >
                    No instant chat replies configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <DeleteConfirmationModal
        open={configurationToDelete !== null}
        itemName={configurationToDelete?.product.name ?? ''}
        itemType="instant chat replies"
        warningMessage="This will permanently delete all instant chat replies for this product."
        confirmLabel="Delete replies"
        onConfirm={() => void handleDeleteConfirm()}
        onClose={() => setConfigurationToDelete(null)}
      />
    </section>
  );
}
