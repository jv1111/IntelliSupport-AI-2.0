import { redirect } from 'next/navigation';

import { ChangePasswordForm } from '@/components/account/change-password-form';
import { EmailAddressesCard } from '@/components/account/email-addresses-card';
import { PhoneNumberForm } from '@/components/account/phone-number-form';
import { ProfileInformationForm } from '@/components/account/profile-information-form';
import { ClientTopbar } from '@/components/client-topbar';
import { PageHeader } from '@/components/page-header';
import { getClientSession } from '@/services/auth/get-client-session';
import { logoutClientAccount } from '@/services/auth/logout-client';
import {
  getClientPasswordStatus,
  updateClientPassword,
} from '@/services/auth/update-client-password';
import {
  addClientEmail,
  deleteClientEmail,
  getClientEmailResendSeconds,
  getMyClientEmails,
  sendClientEmailVerificationCode,
  setPrimaryClientEmail,
  updateClientEmail,
  verifyClientEmail,
} from '@/services/account/client-email-actions';
import type { ClientEmail } from '@/services/account/types';

export default async function AccountPage() {
  const user = await getClientSession();

  if (!user) {
    redirect(`/auth?mode=signin&returnTo=${encodeURIComponent('/account')}`);
  }

  let hasPassword: boolean | null = null;
  let passwordStatusError: string | undefined;

  try {
    hasPassword = await getClientPasswordStatus();
  } catch (error) {
    passwordStatusError =
      error instanceof Error
        ? error.message
        : 'Unable to load password information.';
  }

  let emails: ClientEmail[] = [];
  let emailLoadError: string | undefined;

  try {
    emails = await getMyClientEmails();
  } catch (error) {
    emailLoadError =
      error instanceof Error
        ? error.message
        : 'Unable to load email addresses.';
  }

  async function handleUpdatePassword(
    currentPassword: string | undefined,
    newPassword: string,
    confirmPassword: string,
  ): Promise<void> {
    'use server';

    await updateClientPassword(currentPassword, newPassword, confirmPassword);
  }

  return (
    <>
      <ClientTopbar username={user.username} onLogout={logoutClientAccount} />

      <main className="flex-1">
        <div className="client-container py-6 sm:py-8">
          <PageHeader
            title="My Account"
            description="Manage your personal information and account security."
          />

          <div className="mt-6 flex flex-col gap-4">
            <ProfileInformationForm username={user.username} />
            <EmailAddressesCard
              emails={emails}
              initialError={emailLoadError}
              onRefreshEmails={getMyClientEmails}
              onAddEmail={addClientEmail}
              onUpdateEmail={updateClientEmail}
              onSetPrimaryEmail={setPrimaryClientEmail}
              onSendVerificationCode={sendClientEmailVerificationCode}
              onGetResendSeconds={getClientEmailResendSeconds}
              onVerifyEmail={verifyClientEmail}
              onDeleteEmail={deleteClientEmail}
            />
            <PhoneNumberForm />
            {hasPassword === null ? (
              <p className="text-sm text-text-muted" role="status">
                {passwordStatusError ??
                  'Unable to load password information. Please try again.'}
              </p>
            ) : (
              <ChangePasswordForm
                hasPassword={hasPassword}
                onUpdatePassword={handleUpdatePassword}
              />
            )}
          </div>
        </div>
      </main>
    </>
  );
}

export const instant = false;
