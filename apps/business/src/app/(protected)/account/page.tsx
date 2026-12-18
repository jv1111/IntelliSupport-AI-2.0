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
import { updateBusinessPassword } from '@/services/auth/update-business-password';
import { getMyStore, updateMyStore } from '@/services/store/store-actions';
import type { StoreInformation } from '@/services/store/types';
import {
  accountCountryPrefix,
  accountEmails,
  accountPhones,
  type AccountEmail,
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
  const [resetKey, setResetKey] = useState(0);
  const [emails, setEmails] = useState(accountEmails);
  const [phones, setPhones] = useState(accountPhones);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPasswordConfirmationOpen, setIsPasswordConfirmationOpen] =
    useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [verificationTarget, setVerificationTarget] =
    useState<VerificationTarget | null>(null);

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

  const handleAddEmail = (address: string) => {
    const email: AccountEmail = {
      id: `email-${Date.now()}`,
      label: 'Additional Email',
      address,
      isPrimary: false,
      status: 'unverified',
    };

    setEmails((currentEmails) => [...currentEmails, email]);
    setNotice('Email address added in this preview.');
  };

  const handleUpdateEmail = (emailId: string, address: string) => {
    setEmails((currentEmails) =>
      currentEmails.map((email) =>
        email.id === emailId
          ? { ...email, address, status: 'unverified' }
          : email,
      ),
    );
    setNotice('Email address updated in this preview.');
  };

  const handleSetPrimaryEmail = (emailId: string) => {
    setEmails((currentEmails) =>
      currentEmails.map((email) => ({
        ...email,
        isPrimary: email.id === emailId,
        label:
          email.id === emailId
            ? 'Primary Email'
            : email.label === 'Primary Email'
              ? 'Additional Email'
              : email.label,
      })),
    );
    setNotice('Primary email updated in this preview.');
  };

  const handleVerifyEmail = (emailId: string) => {
    setVerificationTarget({ type: 'email', id: emailId });
  };

  const handleDeleteEmail = (emailId: string) => {
    setEmails((currentEmails) =>
      currentEmails.filter((email) => email.id !== emailId),
    );
    setNotice('Email address deleted in this preview.');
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
  };

  const handleSubmitVerificationCode = () => {
    const isEmail = verificationTarget?.type === 'email';

    setVerificationTarget(null);
    setNotice(
      isEmail
        ? 'Email verification is not connected yet. The address remains unverified.'
        : 'SMS verification is not connected yet. The number remains unverified.',
    );
  };

  const handleResendVerificationCode = () => {
    setNotice('Resending verification codes is not connected yet.');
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
    setEmails(accountEmails);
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
          description: `Enter the 6-digit code sent to ${verifyingEmail?.address ?? 'your email'}`,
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
          <EmailAddressesCard
            key={`email-${resetKey}`}
            emails={emails}
            onAddEmail={handleAddEmail}
            onUpdateEmail={handleUpdateEmail}
            onSetPrimaryEmail={handleSetPrimaryEmail}
            onVerifyEmail={handleVerifyEmail}
            onDeleteEmail={handleDeleteEmail}
          />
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
        onVerify={handleSubmitVerificationCode}
        onResend={handleResendVerificationCode}
        onChangeTarget={handleCloseVerification}
        onClose={handleCloseVerification}
      />
    </div>
  );
}
