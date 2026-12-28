'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Smartphone, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  Input,
  Badge,
  SuccessMessage,
} from '@intellisupport/ui';
import type { AccountPhone } from '@/sample/account';

const MAX_PHONES = 3;

export interface PhoneNumberFormProps {
  countryPrefix: string;
  phones: AccountPhone[];
  successMessage?: string;
  infoMessage?: string;
  onAddPhoneNumber: (phoneNumber: string) => void;
  onUpdatePhoneNumber: (phoneId: string, phoneNumber: string) => void;
  onVerifyPhoneNumber: (phoneId: string) => void;
  onDeletePhoneNumber: (phoneId: string) => void;
}

interface PhoneInputRowProps {
  countryPrefix: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function PhoneInputRow({
  countryPrefix,
  label,
  value,
  onChange,
}: PhoneInputRowProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-surface-subtle px-3 text-sm text-text-primary">
        <span aria-hidden="true">🇵🇭</span>
        <span>{countryPrefix}</span>
      </div>
      <Input
        type="tel"
        label={label}
        placeholder="0917 123 4567"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        containerClassName="flex-1"
        required
      />
    </div>
  );
}

export function PhoneNumberForm({
  countryPrefix,
  phones,
  successMessage,
  infoMessage,
  onAddPhoneNumber,
  onUpdatePhoneNumber,
  onVerifyPhoneNumber,
  onDeletePhoneNumber,
}: PhoneNumberFormProps) {
  const [addingPhone, setAddingPhone] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [phoneToDelete, setPhoneToDelete] = useState<AccountPhone | null>(null);
  const canAddPhone = phones.length < MAX_PHONES;
  const hasUnverifiedPhone = phones.some(
    (phone) => phone.status === 'unverified',
  );

  const handleDeleteConfirm = () => {
    if (phoneToDelete) onDeletePhoneNumber(phoneToDelete.id);
    setPhoneToDelete(null);
  };

  const handleAddPhone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const number = newPhone.trim();

    if (number) {
      onAddPhoneNumber(number);
      setNewPhone('');
      setAddingPhone(false);
    }
  };

  const handleUpdatePhone = (
    event: FormEvent<HTMLFormElement>,
    phoneId: string,
  ) => {
    event.preventDefault();
    const number = phoneDraft.trim();

    if (number) {
      onUpdatePhoneNumber(phoneId, number);
      setEditingPhoneId(null);
      setPhoneDraft('');
    }
  };

  const feedback = (
    <>
      <SuccessMessage message={successMessage} />
      {infoMessage && (
        <Card
          variant="info"
          className="p-3 text-sm text-blue-800"
          role="status"
          aria-live="polite"
        >
          {infoMessage}
        </Card>
      )}
    </>
  );

  return (
    <>
      <Card
        variant="panel"
        className="h-full p-5 md:p-6"
        aria-labelledby="phone-number-heading"
      >
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Smartphone size={19} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="phone-number-heading"
              className="text-base font-semibold text-text-primary"
            >
              Phone Numbers (PH / Philippines Only)
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Verified mobile numbers for PH SMS notifications and 2FA.
            </p>
          </div>
        </div>

        {phones.length === 0 ? (
          <p className="text-sm text-text-muted">No phone numbers added.</p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {phones.map((phone) => (
              <li
                key={phone.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                {editingPhoneId === phone.id ? (
                  <form
                    onSubmit={(event) => handleUpdatePhone(event, phone.id)}
                    className="flex min-w-0 flex-1 flex-col gap-3"
                  >
                    <PhoneInputRow
                      countryPrefix={countryPrefix}
                      label="Phone Number"
                      value={phoneDraft}
                      onChange={setPhoneDraft}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingPhoneId(null);
                          setPhoneDraft('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        Update Phone
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-label">
                        Phone
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-sm text-text-primary">
                          {`🇵🇭 ${countryPrefix} ${phone.number}`}
                        </span>
                        <Badge
                          size="small"
                          variant={
                            phone.status === 'verified' ? 'success' : 'warning'
                          }
                          className="gap-1"
                        >
                          {phone.status === 'verified' ? (
                            <Check size={12} aria-hidden="true" />
                          ) : (
                            <AlertTriangle size={12} aria-hidden="true" />
                          )}
                          {phone.status === 'verified'
                            ? 'Verified'
                            : 'Unverified'}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingPhoneId(phone.id);
                          setPhoneDraft(phone.number);
                        }}
                      >
                        Change Phone
                      </Button>
                      {phone.status === 'unverified' && (
                        <Button
                          type="button"
                          variant="soft"
                          size="sm"
                          onClick={() => onVerifyPhoneNumber(phone.id)}
                        >
                          Verify
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="danger-soft"
                        size="icon"
                        aria-label={`Delete ${phone.number}`}
                        onClick={() => setPhoneToDelete(phone)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {addingPhone ? (
          <form onSubmit={handleAddPhone} className="mt-5 flex flex-col gap-3">
            <PhoneInputRow
              countryPrefix={countryPrefix}
              label="Phone Number"
              value={newPhone}
              onChange={setNewPhone}
            />
            {feedback}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddingPhone(false);
                  setNewPhone('');
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Add Phone
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-4 empty:hidden">{feedback}</div>
        )}

        {addingPhone ? null : canAddPhone ? (
          <Button
            type="button"
            size="sm"
            className="mt-4"
            onClick={() => setAddingPhone(true)}
          >
            Add Phone Number
          </Button>
        ) : (
          <p className="mt-4 text-sm text-text-muted">
            Maximum of {MAX_PHONES} phone numbers reached.
          </p>
        )}

        {hasUnverifiedPhone && (
          <p className="mt-2 text-sm text-text-muted">
            🇵🇭 Supports Philippines (+63) mobile numbers only. Standard SMS
            rates apply.
          </p>
        )}
      </Card>
      <DeleteConfirmationModal
        open={phoneToDelete !== null}
        itemName={
          phoneToDelete ? `${countryPrefix} ${phoneToDelete.number}` : ''
        }
        itemType="phone number"
        warningMessage="This will permanently remove this phone number from your account."
        confirmLabel="Delete phone"
        onConfirm={handleDeleteConfirm}
        onClose={() => setPhoneToDelete(null)}
      />
    </>
  );
}
