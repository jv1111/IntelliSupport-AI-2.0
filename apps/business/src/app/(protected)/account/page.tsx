'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Smartphone } from 'lucide-react';

import {
  Button,
  Card,
  ConfirmationModal,
  VerificationCodeModal,
} from '@intellisupport/ui';
import { ChangePasswordForm } from '@/components/account/change-password-form';
import { EmailAddressesCard } from '@/components/account/email-addresses-card';
import { PhoneNumberForm } from '@/components/account/phone-number-form';
import { StoreInformationForm } from '@/components/account/store-information-form';
import { BusinessHeader } from '@/components/shared/business-header';
import { logoutAllBusinessSessions } from '@/services/auth/logout-all-business';
import {
  addBusinessEmail,
  deleteBusinessEmail,
  getMyBusinessEmails,
  setPrimaryBusinessEmail,
  sendBusinessEmailVerificationCode,
  updateBusinessEmail,
  verifyBusinessEmail,
} from '@/services/business-email/business-email-actions';
import type { BusinessEmail } from '@/services/business-email/types';
import { updateBusinessPassword } from '@/services/auth/update-business-password';
import { getMyStore, updateMyStore } from '@/services/store/store-actions';
import type { StoreInformation } from '@/services/store/types';
import {
  accountCountryPrefix,
  accountPhones,
  type AccountPhone,
} from '@/sample/account';

interface VerificationTarget {
  type: 'email' | 'phone';
  id: string;
}

export default function AccountPage() {
  const router = useRouter();
  const [store, setStore] = useState<StoreInformation | null>(null);
  const [initialStore, setInitialStore] = useState<StoreInformation | null>(
    null,
  );
  const [isStoreLoading, setIsStoreLoading] = useState(true);
  const [isEmailLoading, setIsEmailLoading] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [emails, setEmails] = useState<BusinessEmail[]>([]);
  const [phones, setPhones] = useState(accountPhones);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPasswordConfirmationOpen, setIsPasswordConfirmationOpen] =
    useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [verificationTarget, setVerificationTarget] =
    useState<VerificationTarget | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(
    null,
  );
  const [isVerificationLoading, setIsVerificationLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getMyStore()
      .then((result) => {
        if (!cancelled) {
          setStore(result);
          setInitialStore(result);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setNotice(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load store information.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsStoreLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    getMyBusinessEmails()
      .then((result) => {
        if (!cancelled) {
          setEmails(result);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setNotice(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load email addresses.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsEmailLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateStoreInformation = async (
    updatedStoreName: string,
    updatedDescription: string,
  ) => {
    const updatedStore = await updateMyStore({
      name: updatedStoreName,
      description: updatedDescription,
    });

    setStore(updatedStore);
    setInitialStore(updatedStore);
    setNotice('Store information updated successfully.');
  };

  const handleAddEmail = async (address: string): Promise<boolean> => {
    try {
      const email = await addBusinessEmail({ email: address });
      setEmails((currentEmails) => [...currentEmails, email]);
      setNotice('Email address added successfully.');
      return true;
    } catch (requestError: unknown) {
      setNotice(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to add email address.',
      );
      return false;
    }
  };

  const handleUpdateEmail = async (
    emailId: string,
    address: string,
  ): Promise<boolean> => {
    try {
      const updatedEmail = await updateBusinessEmail(emailId, {
        email: address,
      });

      setEmails(await getMyBusinessEmails());
      setNotice(
        updatedEmail.replacesEmailId
          ? 'Replacement email saved. Verify the new address to replace the current one.'
          : 'Email address updated successfully.',
      );
      return true;
    } catch (requestError: unknown) {
      setNotice(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update email address.',
      );
      return false;
    }
  };

  const handleSetPrimaryEmail = async (emailId: string): Promise<boolean> => {
    try {
      const updatedEmail = await setPrimaryBusinessEmail(emailId);

      setEmails((currentEmails) =>
        currentEmails.map((email) => ({
          ...email,
          isPrimary: email.id === updatedEmail.id,
        })),
      );
      setNotice('Primary email updated successfully.');
      return true;
    } catch (requestError: unknown) {
      setNotice(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update primary email.',
      );
      return false;
    }
  };

  const handleDeleteEmail = async (emailId: string): Promise<boolean> => {
    try {
      await deleteBusinessEmail(emailId);
      setEmails(await getMyBusinessEmails());
      setNotice('Email address deleted successfully.');
      return true;
    } catch (requestError: unknown) {
      setNotice(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to delete email address.',
      );
      return false;
    }
  };

  const handleVerifyEmail = async (emailId: string) => {
    setVerificationTarget({ type: 'email', id: emailId });
    setVerificationError(null);
    setNotice(null);
    setIsVerificationLoading(true);

    try {
      const sent = await sendBusinessEmailVerificationCode(emailId);

      if (!sent) {
        throw new Error('Unable to generate verification code.');
      }

      setNotice('Verification code generated. Check the backend console.');
    } catch (requestError: unknown) {
      setVerificationError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to send verification code.',
      );
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleAddPhoneNumber = (number: string) => {
    const phone: AccountPhone = {
      id: `phone-${Date.now()}`,
      number,
      status: 'unverified',
    };

    setPhones((currentPhones) => [...currentPhones, phone]);
    setNotice('Phone number added in this preview.');
  };

  const handleUpdatePhoneNumber = (phoneId: string, number: string) => {
    setPhones((currentPhones) =>
      currentPhones.map((phone) =>
        phone.id === phoneId
          ? { ...phone, number, status: 'unverified' }
          : phone,
      ),
    );
    setNotice('Phone number updated in this preview.');
  };

  const handleVerifyPhoneNumber = (phoneId: string) => {
    setVerificationTarget({ type: 'phone', id: phoneId });
  };

  const handleCloseVerification = () => {
    setVerificationTarget(null);
    setVerificationError(null);
  };

  const handleSubmitVerificationCode = async (code: string) => {
    if (!verificationTarget) return;

    if (verificationTarget.type === 'phone') {
      setVerificationTarget(null);
      setNotice(
        'SMS verification is not connected yet. The number remains unverified.',
      );
      return;
    }

    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      await verifyBusinessEmail(verificationTarget.id, code);
      setEmails(await getMyBusinessEmails());

      setNotice('Email address verified successfully.');
      setVerificationTarget(null);
    } catch (requestError: unknown) {
      setVerificationError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to verify email address.',
      );
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleResendVerificationCode = async () => {
    if (!verificationTarget) return;

    if (verificationTarget.type === 'phone') {
      setNotice('Resending verification codes is not connected yet.');
      return;
    }

    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      const sent = await sendBusinessEmailVerificationCode(
        verificationTarget.id,
      );

      if (!sent) {
        throw new Error('Unable to generate verification code.');
      }

      setNotice(
        'A new verification code was generated. Check the backend console.',
      );
    } catch (requestError: unknown) {
      setVerificationError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to resend verification code.',
      );
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleDeletePhoneNumber = (phoneId: string) => {
    setPhones((currentPhones) =>
      currentPhones.filter((phone) => phone.id !== phoneId),
    );
    setNotice('Phone number deleted in this preview.');
  };

  const handleUpdatePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<void> => {
    await updateBusinessPassword(currentPassword, newPassword);
    setNotice('Password updated successfully.');
    setIsPasswordConfirmationOpen(true);
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);

    try {
      await logoutAllBusinessSessions();
      setIsPasswordConfirmationOpen(false);
      router.replace('/auth');
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Unable to log out of all devices. Please try again.',
      );
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleSaveAll = () => {
    setNotice('All changes are saved in this preview.');
  };

  const handleCancel = () => {
    setStore(initialStore);
    setPhones(accountPhones);
    setNotice(null);
    setResetKey((currentKey) => currentKey + 1);
  };

  const verifyingEmail =
    verificationTarget?.type === 'email'
      ? emails.find((email) => email.id === verificationTarget.id)
      : undefined;
  const verifyingPhone =
    verificationTarget?.type === 'phone'
      ? phones.find((phone) => phone.id === verificationTarget.id)
      : undefined;

  const verificationContent =
    verificationTarget?.type === 'email'
      ? {
          title: 'Verify Email Address',
          icon: <Mail size={22} aria-hidden="true" />,
          description: `Enter the 6-digit code sent to ${verifyingEmail?.email ?? 'your email'}`,
          changeLabel: 'Change email address',
        }
      : {
          title: 'Verify Phone Number',
          icon: <Smartphone size={22} aria-hidden="true" />,
          description: `Enter the 6-digit code sent to ${accountCountryPrefix} ${verifyingPhone?.number ?? ''}`,
          changeLabel: 'Change phone number',
        };

  return (
    <div className="flex h-full flex-col">
      <BusinessHeader
        breadcrumbs={[
          {
            label: 'My Account',
            current: true,
            emphasized: true,
          },
        ]}
      />

      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-subtle px-4 py-5 md:px-6">
        <div className="mb-4 border-b border-border-subtle pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            My Account
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your store settings, account credentials, and contact
            verification.
          </p>
          {notice && (
            <Card
              variant="info"
              className="mt-4 p-3 text-sm text-blue-800"
              role="status"
              aria-live="polite"
            >
              {notice}
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {isStoreLoading ? (
            <Card variant="panel" className="p-5 md:p-6">
              <p className="text-sm text-text-muted">
                Loading store information...
              </p>
            </Card>
          ) : store ? (
            <StoreInformationForm
              key={`store-${resetKey}-${store.id}`}
              username={store.username}
              accountCreatedAt={new Date(
                store.accountCreatedAt,
              ).toLocaleDateString('en-PH', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
              storeName={store.name}
              storeUrl={`${store.slug}.intellisupport.com`}
              description={store.description}
              onUpdateStoreInformation={handleUpdateStoreInformation}
            />
          ) : (
            <Card
              variant="info"
              className="p-5 text-sm text-feedback-danger-strong"
              role="alert"
            >
              {notice ?? 'Unable to load store information.'}
            </Card>
          )}
          {isEmailLoading ? (
            <Card variant="panel" className="p-5 md:p-6">
              <p className="text-sm text-text-muted">
                Loading email addresses...
              </p>
            </Card>
          ) : (
            <EmailAddressesCard
              key={`email-${resetKey}`}
              emails={emails}
              onAddEmail={handleAddEmail}
              onUpdateEmail={handleUpdateEmail}
              onSetPrimaryEmail={handleSetPrimaryEmail}
              onVerifyEmail={handleVerifyEmail}
              onDeleteEmail={handleDeleteEmail}
            />
          )}
          <PhoneNumberForm
            key={`phone-${resetKey}`}
            countryPrefix={accountCountryPrefix}
            phones={phones}
            onAddPhoneNumber={handleAddPhoneNumber}
            onUpdatePhoneNumber={handleUpdatePhoneNumber}
            onVerifyPhoneNumber={handleVerifyPhoneNumber}
            onDeletePhoneNumber={handleDeletePhoneNumber}
          />
          <ChangePasswordForm
            key={`password-${resetKey}`}
            onUpdatePassword={handleUpdatePassword}
          />
        </div>
      </div>
      <footer className="sticky bottom-0 z-10 flex shrink-0 justify-end gap-2 border-t border-border bg-surface px-4 py-3 md:px-6">
        <Button size="sm" onClick={handleSaveAll}>
          Save All Changes
        </Button>
        <Button variant="outline" size="sm" onClick={handleCancel}>
          Cancel
        </Button>
      </footer>
      <ConfirmationModal
        open={isPasswordConfirmationOpen}
        title="Password updated"
        description="Your password has been changed. You can end every active session, including this device, or keep this device logged in."
        confirmLabel={
          isLoggingOutAll ? 'Logging out...' : 'Log out all devices'
        }
        cancelLabel="Keep me logged in"
        variant="danger"
        isLoading={isLoggingOutAll}
        onConfirm={handleLogoutAll}
        onClose={() => setIsPasswordConfirmationOpen(false)}
      />
      <VerificationCodeModal
        open={verificationTarget !== null}
        title={verificationContent.title}
        icon={verificationContent.icon}
        description={verificationContent.description}
        changeLabel={verificationContent.changeLabel}
        error={verificationError ?? undefined}
        isLoading={isVerificationLoading}
        onVerify={handleSubmitVerificationCode}
        onResend={handleResendVerificationCode}
        onChangeTarget={handleCloseVerification}
        onClose={handleCloseVerification}
      />
    </div>
  );
}
