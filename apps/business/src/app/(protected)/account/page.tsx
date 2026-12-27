'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Smartphone } from 'lucide-react';

import {
  Button,
  Card,
  ConfirmationModal,
  ErrorMessage,
  SuccessMessage,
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
  getBusinessEmailResendSeconds,
  getMyBusinessEmails,
  setPrimaryBusinessEmail,
  sendBusinessEmailVerificationCode,
  updateBusinessEmail,
  verifyBusinessEmail,
} from '@/services/business-email/business-email-actions';
import type { BusinessEmail } from '@/services/business-email/types';
import {
  getBusinessPasswordStatus,
  updateBusinessPassword,
} from '@/services/auth/update-business-password';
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
  resendSeconds?: number;
}

type NoticeSection =
  'page' | 'store' | 'email' | 'phone' | 'password' | 'verification';

type NoticeType = 'success' | 'info' | 'error';

interface Notice {
  section: NoticeSection;
  message: string;
  type: NoticeType;
}

export default function AccountPage() {
  const router = useRouter();
  const [store, setStore] = useState<StoreInformation | null>(null);
  const [initialStore, setInitialStore] = useState<StoreInformation | null>(
    null,
  );
  const [isStoreLoading, setIsStoreLoading] = useState(true);
  const [isEmailLoading, setIsEmailLoading] = useState(true);
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [isPasswordStatusLoading, setIsPasswordStatusLoading] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [emails, setEmails] = useState<BusinessEmail[]>([]);
  const [phones, setPhones] = useState(accountPhones);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isPasswordConfirmationOpen, setIsPasswordConfirmationOpen] =
    useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [verificationTarget, setVerificationTarget] =
    useState<VerificationTarget | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(
    null,
  );
  const [isVerificationLoading, setIsVerificationLoading] = useState(false);

  const showNotice = (
    section: NoticeSection,
    message: string,
    type: NoticeType = 'success',
  ) => {
    setNotice({ section, message, type });
  };

  const showErrorNotice = useCallback((message: string) => {
    setNotice({ section: 'page', message, type: 'error' });
  }, []);

  const clearNotice = () => {
    setNotice(null);
  };

  const getNoticeMessage = (
    section: NoticeSection,
    type: NoticeType = 'success',
  ) =>
    notice?.section === section && notice.type === type
      ? notice.message
      : undefined;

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
          showErrorNotice(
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
  }, [showErrorNotice]);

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
          showErrorNotice(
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
  }, [showErrorNotice]);

  useEffect(() => {
    let cancelled = false;

    getBusinessPasswordStatus()
      .then((result) => {
        if (!cancelled) {
          setHasPassword(result);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          showErrorNotice(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load password information.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsPasswordStatusLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [showErrorNotice]);

  const handleUpdateStoreInformation = async (
    updatedStoreName: string,
    updatedDescription: string,
  ) => {
    clearNotice();

    const updatedStore = await updateMyStore({
      name: updatedStoreName,
      description: updatedDescription,
    });

    setStore(updatedStore);
    setInitialStore(updatedStore);
    router.refresh();
    showNotice('store', 'Store information updated successfully.');
  };

  const handleAddEmail = async (address: string): Promise<void> => {
    clearNotice();

    const addedEmail = await addBusinessEmail({ email: address });

    setEmails((currentEmails) => [...currentEmails, addedEmail]);
    showNotice('email', 'Email address added successfully.');
  };

  const handleUpdateEmail = async (
    emailId: string,
    address: string,
  ): Promise<void> => {
    clearNotice();

    const updatedEmail = await updateBusinessEmail(emailId, {
      email: address,
    });

    setEmails(await getMyBusinessEmails());
    showNotice(
      'email',
      updatedEmail.replacesEmailId
        ? 'Replacement email saved. Verify the new address to replace the current one.'
        : 'Email address updated successfully.',
    );
  };

  const handleSetPrimaryEmail = async (emailId: string): Promise<void> => {
    clearNotice();

    const updatedEmail = await setPrimaryBusinessEmail(emailId);

    setEmails((currentEmails) =>
      currentEmails.map((email) => ({
        ...email,
        isPrimary: email.id === updatedEmail.id,
      })),
    );
    showNotice('email', 'Primary email updated successfully.');
  };

  const handleDeleteEmail = async (emailId: string): Promise<void> => {
    clearNotice();

    await deleteBusinessEmail(emailId);
    setEmails(await getMyBusinessEmails());
    showNotice('email', 'Email address deleted successfully.');
  };

  const refreshResendSeconds = async (emailId: string) => {
    const resendSeconds = await getBusinessEmailResendSeconds(emailId).catch(
      () => undefined,
    );

    setVerificationTarget((current) =>
      current?.type === 'email' && current.id === emailId
        ? { ...current, resendSeconds }
        : current,
    );
  };

  const handleVerifyEmail = async (emailId: string) => {
    setVerificationTarget({ type: 'email', id: emailId });
    setVerificationError(null);
    clearNotice();
    setIsVerificationLoading(true);

    try {
      const sent = await sendBusinessEmailVerificationCode(emailId);

      if (!sent) {
        throw new Error('Unable to generate verification code.');
      }

      showNotice(
        'verification',
        'Verification code sent. Check your email inbox.',
      );
    } catch (requestError: unknown) {
      setVerificationError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to send verification code.',
      );
    } finally {
      await refreshResendSeconds(emailId);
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
    showNotice('phone', 'Phone number added in this preview.');
  };

  const handleUpdatePhoneNumber = (phoneId: string, number: string) => {
    setPhones((currentPhones) =>
      currentPhones.map((phone) =>
        phone.id === phoneId
          ? { ...phone, number, status: 'unverified' }
          : phone,
      ),
    );
    showNotice('phone', 'Phone number updated in this preview.');
  };

  const handleVerifyPhoneNumber = (phoneId: string) => {
    clearNotice();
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
      showNotice(
        'phone',
        'SMS verification is not connected yet. The number remains unverified.',
        'info',
      );
      return;
    }

    clearNotice();
    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      await verifyBusinessEmail(verificationTarget.id, code);
      setEmails(await getMyBusinessEmails());

      showNotice('email', 'Email address verified successfully.');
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
      setVerificationError(
        'Resending verification codes is not connected yet.',
      );
      return;
    }

    clearNotice();
    setVerificationError(null);
    setIsVerificationLoading(true);

    try {
      const sent = await sendBusinessEmailVerificationCode(
        verificationTarget.id,
      );

      if (!sent) {
        throw new Error('Unable to generate verification code.');
      }

      showNotice(
        'verification',
        'A new verification code was sent. Check your email inbox.',
      );
    } catch (requestError: unknown) {
      setVerificationError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to resend verification code.',
      );
    } finally {
      await refreshResendSeconds(verificationTarget.id);
      setIsVerificationLoading(false);
    }
  };

  const handleDeletePhoneNumber = (phoneId: string) => {
    setPhones((currentPhones) =>
      currentPhones.filter((phone) => phone.id !== phoneId),
    );
    showNotice('phone', 'Phone number deleted in this preview.');
  };

  const handleUpdatePassword = async (
    currentPassword: string | undefined,
    newPassword: string,
    confirmPassword: string,
  ): Promise<void> => {
    const isAddingPassword = !hasPassword;
    clearNotice();

    await updateBusinessPassword(currentPassword, newPassword, confirmPassword);
    setHasPassword(true);
    showNotice(
      'password',
      isAddingPassword
        ? 'Password added successfully.'
        : 'Password updated successfully.',
    );

    if (!isAddingPassword) {
      setIsPasswordConfirmationOpen(true);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    setLogoutError(null);

    try {
      await logoutAllBusinessSessions();
      setIsPasswordConfirmationOpen(false);
      router.replace('/auth');
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : 'Unable to log out of all devices. Please try again.',
      );
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleSaveAll = () => {
    showNotice('page', 'All changes are saved in this preview.');
  };

  const handleCancel = () => {
    setStore(initialStore);
    setPhones(accountPhones);
    clearNotice();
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
          <ErrorMessage
            message={getNoticeMessage('page', 'error')}
            variant="banner"
            className="mt-4"
          />
          <SuccessMessage message={getNoticeMessage('page')} className="mt-4" />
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
              storeUrl={`${(process.env.NEXT_PUBLIC_CLIENT_URL ?? '').replace(/\/+$/, '')}/store/${store.slug}`}
              description={store.description}
              successMessage={getNoticeMessage('store')}
              onUpdateStoreInformation={handleUpdateStoreInformation}
            />
          ) : (
            <Card variant="panel" className="p-5 md:p-6">
              <p className="text-sm text-text-muted">
                Store information is unavailable.
              </p>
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
              successMessage={getNoticeMessage('email')}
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
            successMessage={getNoticeMessage('phone')}
            infoMessage={getNoticeMessage('phone', 'info')}
            onAddPhoneNumber={handleAddPhoneNumber}
            onUpdatePhoneNumber={handleUpdatePhoneNumber}
            onVerifyPhoneNumber={handleVerifyPhoneNumber}
            onDeletePhoneNumber={handleDeletePhoneNumber}
          />
          {isPasswordStatusLoading ? (
            <Card variant="panel" className="p-5 md:p-6">
              <p className="text-sm text-text-muted">
                Loading password information...
              </p>
            </Card>
          ) : hasPassword === null ? (
            <Card variant="panel" className="p-5 md:p-6">
              <p className="text-sm text-text-muted">
                Password information is unavailable. Please refresh the page.
              </p>
            </Card>
          ) : (
            <ChangePasswordForm
              key={`password-${resetKey}-${hasPassword}`}
              hasPassword={hasPassword}
              successMessage={getNoticeMessage('password')}
              onUpdatePassword={handleUpdatePassword}
            />
          )}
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
        errorMessage={logoutError}
        onConfirm={handleLogoutAll}
        onClose={() => {
          setIsPasswordConfirmationOpen(false);
          setLogoutError(null);
        }}
      />
      <VerificationCodeModal
        open={verificationTarget !== null}
        title={verificationContent.title}
        icon={verificationContent.icon}
        description={verificationContent.description}
        changeLabel={verificationContent.changeLabel}
        resendSeconds={verificationTarget?.resendSeconds}
        error={verificationError ?? undefined}
        successMessage={getNoticeMessage('verification')}
        isLoading={isVerificationLoading}
        onVerify={handleSubmitVerificationCode}
        onResend={handleResendVerificationCode}
        onChangeTarget={handleCloseVerification}
        onClose={handleCloseVerification}
      />
    </div>
  );
}
