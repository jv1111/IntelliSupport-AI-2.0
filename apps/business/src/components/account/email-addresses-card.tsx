'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Mail, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  Input,
  SmallBadge,
} from '@intellisupport/ui';
import type { BusinessEmail } from '@/services/business-email/types';

export interface EmailAddressesCardProps {
  emails: BusinessEmail[];
  onAddEmail: (address: string) => Promise<boolean>;
  onUpdateEmail: (emailId: string, address: string) => Promise<boolean>;
  onSetPrimaryEmail: (emailId: string) => Promise<boolean>;
  onVerifyEmail: (emailId: string) => void;
  onDeleteEmail: (emailId: string) => Promise<boolean>;
}

const MAX_EMAILS = 3;

export function EmailAddressesCard({
  emails,
  onAddEmail,
  onUpdateEmail,
  onSetPrimaryEmail,
  onVerifyEmail,
  onDeleteEmail,
}: EmailAddressesCardProps) {
  const [addingEmail, setAddingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [editingEmailId, setEditingEmailId] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState('');
  const [emailToDelete, setEmailToDelete] = useState<BusinessEmail | null>(
    null,
  );

  const activeEmailCount = emails.filter(
    (email) => !email.replacesEmailId,
  ).length;

  const canAddEmail = activeEmailCount < MAX_EMAILS;

  const handleDeleteConfirm = async () => {
    if (emailToDelete && (await onDeleteEmail(emailToDelete.id))) {
      setEmailToDelete(null);
    }
  };

  const handleAddEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = newEmail.trim();

    if (address && (await onAddEmail(address))) {
      setNewEmail('');
      setAddingEmail(false);
    }
  };

  const handleUpdateEmail = async (
    event: FormEvent<HTMLFormElement>,
    emailId: string,
  ) => {
    event.preventDefault();
    const address = emailDraft.trim();

    if (address && (await onUpdateEmail(emailId, address))) {
      setEditingEmailId(null);
      setEmailDraft('');
    }
  };

  return (
    <>
      <Card
        variant="panel"
        className="h-full p-5 md:p-6"
        aria-labelledby="email-addresses-heading"
      >
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Mail size={19} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="email-addresses-heading"
              className="text-base font-semibold text-text-primary"
            >
              Email Addresses
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Manage verified email accounts linked to your business.
            </p>
          </div>
        </div>

        <ul className="divide-y divide-border-subtle">
          {emails.map((email) => (
            <li
              key={email.id}
              className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              {editingEmailId === email.id ? (
                <form
                  onSubmit={(event) => handleUpdateEmail(event, email.id)}
                  className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-end"
                >
                  <Input
                    type="email"
                    label={`Update ${email.isPrimary ? 'primary' : 'additional'} email`}
                    value={emailDraft}
                    onChange={(event) => setEmailDraft(event.target.value)}
                    containerClassName="min-w-0 flex-1"
                    required
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingEmailId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary">
                      {email.replacesEmailId
                        ? 'Replacement Email'
                        : email.isPrimary
                          ? 'Primary Email'
                          : 'Additional Email'}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm break-all text-text-secondary">
                        {email.email}
                      </span>
                      <SmallBadge
                        variant={email.verifiedAt ? 'success' : 'warning'}
                        className="gap-1"
                      >
                        {email.verifiedAt ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <AlertTriangle size={12} aria-hidden="true" />
                        )}
                        {email.verifiedAt
                          ? 'Verified'
                          : email.replacesEmailId
                            ? 'Pending Verification'
                            : 'Unverified'}
                      </SmallBadge>
                    </div>
                    {email.replacesEmailId && (
                      <p className="mt-2 text-xs text-text-muted">
                        Your current email remains active until this address is
                        verified.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingEmailId(email.id);
                        setEmailDraft(email.email);
                      }}
                    >
                      Change Email
                    </Button>
                    {!email.isPrimary && email.verifiedAt && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSetPrimaryEmail(email.id)}
                      >
                        Set as Primary
                      </Button>
                    )}
                    {!email.verifiedAt && (
                      <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={() => onVerifyEmail(email.id)}
                      >
                        Verify
                      </Button>
                    )}
                    {!email.isPrimary && (
                      <Button
                        type="button"
                        variant="danger-soft"
                        size="icon"
                        aria-label={`Delete ${email.email}`}
                        onClick={() => setEmailToDelete(email)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
          {emails.length === 0 && (
            <li className="py-4 text-sm text-text-muted">
              No email addresses linked to this account.
            </li>
          )}
        </ul>

        {addingEmail ? (
          <form onSubmit={handleAddEmail} className="mt-5 flex flex-col gap-2">
            <Input
              type="email"
              label="Email Address"
              placeholder="name@example.com"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddingEmail(false);
                  setNewEmail('');
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Add Email
              </Button>
            </div>
          </form>
        ) : canAddEmail ? (
          <Button
            type="button"
            size="sm"
            className="mt-4"
            onClick={() => setAddingEmail(true)}
          >
            Add Email Address
          </Button>
        ) : (
          <p className="mt-4 text-sm text-text-muted">
            Maximum of {MAX_EMAILS} email addresses reached.
          </p>
        )}
      </Card>
      <DeleteConfirmationModal
        open={emailToDelete !== null}
        itemName={emailToDelete?.email ?? ''}
        itemType="email address"
        warningMessage="This will permanently remove this email address from your account."
        confirmLabel="Delete email"
        onConfirm={handleDeleteConfirm}
        onClose={() => setEmailToDelete(null)}
      />
    </>
  );
}
