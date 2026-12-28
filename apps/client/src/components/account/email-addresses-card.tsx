'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Mail, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  ErrorMessage,
  Input,
  Badge,
  VerificationCodeModal,
} from '@intellisupport/ui';
import type { ClientEmail } from '@/services/account/types';

interface EmailAddressesCardProps {
  emails: ClientEmail[];
  initialError?: string;
  onRefreshEmails: () => Promise<ClientEmail[]>;
  onAddEmail: (address: string) => Promise<ClientEmail>;
  onUpdateEmail: (emailId: string, address: string) => Promise<ClientEmail>;
  onSetPrimaryEmail: (emailId: string) => Promise<ClientEmail>;
  onSendVerificationCode: (emailId: string) => Promise<boolean>;
  onGetResendSeconds: (emailId: string) => Promise<number>;
  onVerifyEmail: (emailId: string, code: string) => Promise<ClientEmail>;
  onDeleteEmail: (emailId: string) => Promise<void>;
}

const MAX_EMAILS = 3;

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function EmailAddressesCard({
  emails: initialEmails,
  initialError,
  onRefreshEmails,
  onAddEmail,
  onUpdateEmail,
  onSetPrimaryEmail,
  onSendVerificationCode,
  onGetResendSeconds,
  onVerifyEmail,
  onDeleteEmail,
}: EmailAddressesCardProps) {
  const [emails, setEmails] = useState(initialEmails);
  const [addingEmail, setAddingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [addError, setAddError] = useState('');
  const [editingEmailId, setEditingEmailId] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState('');
  const [editError, setEditError] = useState('');
  const [primaryError, setPrimaryError] = useState('');
  const [emailToDelete, setEmailToDelete] = useState<ClientEmail | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [verificationTarget, setVerificationTarget] =
    useState<ClientEmail | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(
    null,
  );
  const [isVerificationLoading, setIsVerificationLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const canAddEmail =
    emails.filter((email) => !email.replacesEmailId).length < MAX_EMAILS;

  const handleAddEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const address = newEmail.trim();

    if (!address) return;

    setAddError('');
    setNotice(null);

    try {
      const addedEmail = await onAddEmail(address);

      setEmails((currentEmails) => [...currentEmails, addedEmail]);
      setNewEmail('');
      setAddingEmail(false);
      setNotice('Email address added successfully.');
    } catch (error) {
      setAddError(getErrorMessage(error, 'Unable to add email address.'));
    }
  };

  const handleUpdateEmail = async (
    event: FormEvent<HTMLFormElement>,
    emailId: string,
  ) => {
    event.preventDefault();

    const address = emailDraft.trim();

    if (!address) return;

    setEditError('');

    try {
      const updatedEmail = await onUpdateEmail(emailId, address);

      setEmails((currentEmails) =>
        updatedEmail.id === emailId
          ? currentEmails.map((email) =>
              email.id === emailId ? updatedEmail : email,
            )
          : [...currentEmails, updatedEmail],
      );
      setEditingEmailId(null);
      setEmailDraft('');
      setNotice(
        updatedEmail.replacesEmailId
          ? 'Replacement email saved. Verify the new address to replace the current one.'
          : 'Email address updated successfully.',
      );
    } catch (error) {
      setEditError(getErrorMessage(error, 'Unable to update email address.'));
    }
  };

  const handleSetPrimaryEmail = async (emailId: string) => {
    setPrimaryError('');

    try {
      const primaryEmail = await onSetPrimaryEmail(emailId);

      setEmails((currentEmails) =>
        currentEmails.map((email) => ({
          ...email,
          isPrimary: email.id === primaryEmail.id,
        })),
      );
      setNotice('Primary email updated successfully.');
    } catch (error) {
      setPrimaryError(
        getErrorMessage(error, 'Unable to update primary email.'),
      );
    }
  };

  const handleVerifyEmail = async (email: ClientEmail) => {
    setVerificationTarget(email);
    setVerificationError(null);
    setResendSeconds(0);
    setIsVerificationLoading(true);

    try {
      await onSendVerificationCode(email.id);
      setNotice('Verification code sent. Check your email inbox.');
    } catch (error) {
      setVerificationError(
        getErrorMessage(error, 'Unable to send verification code.'),
      );
    } finally {
      const remainingSeconds = await onGetResendSeconds(email.id).catch(
        () => 0,
      );

      setResendSeconds(remainingSeconds);
      setIsVerificationLoading(false);
    }
  };

  const handleSubmitVerificationCode = async (code: string) => {
    if (!verificationTarget) return;

    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      await onVerifyEmail(verificationTarget.id, code);
      setEmails(await onRefreshEmails());
      setNotice('Email address verified successfully.');
      setVerificationTarget(null);
    } catch (error) {
      setVerificationError(
        getErrorMessage(error, 'Unable to verify email address.'),
      );
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleResendVerificationCode = async () => {
    if (!verificationTarget) return;

    const emailId = verificationTarget.id;

    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      await onSendVerificationCode(emailId);
      setNotice('A new verification code was sent. Check your email inbox.');
    } catch (error) {
      setVerificationError(
        getErrorMessage(error, 'Unable to resend verification code.'),
      );
    } finally {
      const remainingSeconds = await onGetResendSeconds(emailId).catch(() => 0);

      setResendSeconds(remainingSeconds);
      setIsVerificationLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!emailToDelete || isDeleting) return;

    setDeleteError('');
    setIsDeleting(true);

    try {
      await onDeleteEmail(emailToDelete.id);
      setEmails((currentEmails) =>
        currentEmails.filter((email) => email.id !== emailToDelete.id),
      );
      setEmailToDelete(null);
      setNotice('Email address deleted successfully.');
    } catch (error) {
      setDeleteError(getErrorMessage(error, 'Unable to delete email address.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseDeleteModal = () => {
    if (isDeleting) return;

    setEmailToDelete(null);
    setDeleteError('');
  };

  const handleCloseVerification = () => {
    if (isVerificationLoading) return;

    setVerificationTarget(null);
    setVerificationError(null);
  };

  const feedback = (
    <div className="mt-4 flex flex-col gap-2 empty:hidden">
      <ErrorMessage message={initialError} variant="inline" />
      <ErrorMessage message={primaryError} variant="inline" />

      {notice && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800"
        >
          {notice}
        </p>
      )}
    </div>
  );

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
              Manage email addresses linked to your client account.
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
                  className="flex min-w-0 flex-1 flex-col gap-2"
                >
                  <Input
                    type="email"
                    label={`Update ${email.isPrimary ? 'primary' : 'additional'} email`}
                    value={emailDraft}
                    onChange={(event) => {
                      setEmailDraft(event.target.value);
                      setEditError('');
                    }}
                    containerClassName="min-w-0"
                    required
                  />
                  <ErrorMessage message={editError} variant="inline" />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingEmailId(null);
                        setEmailDraft('');
                        setEditError('');
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Save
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
                      <Badge
                        size="small"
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
                      </Badge>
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
                        setEditError('');
                      }}
                    >
                      Change Email
                    </Button>

                    {!email.isPrimary && email.verifiedAt && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetPrimaryEmail(email.id)}
                      >
                        Set as Primary
                      </Button>
                    )}

                    {!email.verifiedAt && (
                      <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={() => handleVerifyEmail(email)}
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
              onChange={(event) => {
                setNewEmail(event.target.value);
                setAddError('');
              }}
              required
            />
            <ErrorMessage message={addError} variant="inline" />
            {feedback}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddingEmail(false);
                  setNewEmail('');
                  setAddError('');
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Add Email
              </Button>
            </div>
          </form>
        ) : (
          <>
            {feedback}

            {canAddEmail ? (
              <Button
                type="button"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setNotice(null);
                  setPrimaryError('');
                  setAddingEmail(true);
                }}
              >
                Add Email Address
              </Button>
            ) : (
              <p className="mt-4 text-sm text-text-muted">
                Maximum of {MAX_EMAILS} email addresses reached.
              </p>
            )}
          </>
        )}
      </Card>

      <DeleteConfirmationModal
        open={emailToDelete !== null}
        itemName={emailToDelete?.email ?? ''}
        itemType="email address"
        warningMessage="This permanently removes the email address from your client account."
        confirmLabel="Delete email"
        isLoading={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleDeleteConfirm}
        onClose={handleCloseDeleteModal}
      />

      <VerificationCodeModal
        open={verificationTarget !== null}
        title="Verify Email Address"
        icon={<Mail size={22} aria-hidden="true" />}
        description={`Enter the 6-digit code sent to ${verificationTarget?.email ?? 'your email'}`}
        changeLabel="Change email address"
        resendSeconds={resendSeconds}
        error={verificationError ?? undefined}
        isLoading={isVerificationLoading}
        onVerify={handleSubmitVerificationCode}
        onResend={handleResendVerificationCode}
        onChangeTarget={handleCloseVerification}
        onClose={handleCloseVerification}
      />
    </>
  );
}
