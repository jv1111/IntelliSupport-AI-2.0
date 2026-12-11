'use client';

import { useState } from 'react';
import { Mail, Smartphone } from 'lucide-react';

import { Button, Card, VerificationCodeModal } from '@intellisupport/ui';
import { ChangePasswordForm } from '@/components/account/change-password-form';
import { EmailAddressesCard } from '@/components/account/email-addresses-card';
import { PhoneNumberForm } from '@/components/account/phone-number-form';
import { StoreInformationForm } from '@/components/account/store-information-form';
import { BusinessHeader } from '@/components/shared/business-header';
import {
  accountCountryPrefix,
  accountCreatedAt,
  accountEmails,
  accountPhones,
  accountStoreDescription,
  accountStoreName,
  accountStoreUrl,
  accountUsername,
  type AccountEmail,
  type AccountPhone,
} from '@/sample/account';

interface VerificationTarget {
  type: 'email' | 'phone';
  id: string;
}

export default function AccountPage() {
  const [storeName, setStoreName] = useState(accountStoreName);
  const [storeDescription, setStoreDescription] = useState(
    accountStoreDescription,
  );
  const [resetKey, setResetKey] = useState(0);
  const [emails, setEmails] = useState(accountEmails);
  const [phones, setPhones] = useState(accountPhones);
  const [notice, setNotice] = useState<string | null>(null);
  const [verificationTarget, setVerificationTarget] =
    useState<VerificationTarget | null>(null);

  const handleUpdateStoreInformation = (
    updatedStoreName: string,
    updatedDescription: string,
  ) => {
    setStoreName(updatedStoreName);
    setStoreDescription(updatedDescription);
    setNotice('Store information updated in this preview.');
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

  const handleUpdatePassword = (
    currentPassword: string,
    newPassword: string,
  ) => {
    if (!currentPassword || !newPassword) {
      setNotice('Enter your current and new password before updating.');
      return;
    }

    setNotice('Password updates are ready to connect to the account API.');
  };

  const handleSaveAll = () => {
    setNotice('All changes are saved in this preview.');
  };

  const handleCancel = () => {
    setStoreName(accountStoreName);
    setStoreDescription(accountStoreDescription);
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
          <StoreInformationForm
            key={`store-${resetKey}`}
            username={accountUsername}
            accountCreatedAt={accountCreatedAt}
            storeName={storeName}
            storeUrl={accountStoreUrl}
            description={storeDescription}
            onUpdateStoreInformation={handleUpdateStoreInformation}
          />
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
