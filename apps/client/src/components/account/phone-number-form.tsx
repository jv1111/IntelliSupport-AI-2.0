'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Smartphone, Trash2 } from 'lucide-react';

import {
  Button,
  Card,
  DeleteConfirmationModal,
  Input,
  Badge,
} from '@intellisupport/ui';

interface ClientPhone {
  id: string;
  number: string;
  status: 'verified' | 'unverified';
}

const MAX_PHONES = 3;

interface PhoneInputRowProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function PhoneInputRow({ label, value, onChange }: PhoneInputRowProps) {
  return (
    <Input
      type="tel"
      label={label}
      placeholder="+63 917 123 4567"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      containerClassName="flex-1"
      autoComplete="tel"
      required
    />
  );
}

export function PhoneNumberForm() {
  const [phones, setPhones] = useState<ClientPhone[]>([]);
  const [addingPhone, setAddingPhone] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [phoneToDelete, setPhoneToDelete] = useState<ClientPhone | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canAddPhone = phones.length < MAX_PHONES;
  const hasUnverifiedPhone = phones.some(
    (phone) => phone.status === 'unverified',
  );

  const handleDeleteConfirm = () => {
    if (phoneToDelete) {
      setPhones((currentPhones) =>
        currentPhones.filter((phone) => phone.id !== phoneToDelete.id),
      );
      setNotice('Phone number removed from this preview only.');
    }

    setPhoneToDelete(null);
  };

  const handleAddPhone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const number = newPhone.trim();

    if (!number) return;

    setPhones((currentPhones) => [
      ...currentPhones,
      {
        id: `phone-${Date.now()}-${currentPhones.length}`,
        number,
        status: 'unverified',
      },
    ]);

    setNewPhone('');
    setAddingPhone(false);
    setNotice('Phone number added to this preview only.');
  };

  const handleUpdatePhone = (
    event: FormEvent<HTMLFormElement>,
    phoneId: string,
  ) => {
    event.preventDefault();

    const number = phoneDraft.trim();

    if (!number) return;

    setPhones((currentPhones) =>
      currentPhones.map((phone) =>
        phone.id === phoneId
          ? { ...phone, number, status: 'unverified' }
          : phone,
      ),
    );

    setEditingPhoneId(null);
    setPhoneDraft('');
    setNotice('Phone number updated in this preview only.');
  };

  const handleVerifyPhone = () => {
    setNotice(
      'SMS verification is not connected yet. The phone number remains unverified.',
    );
  };

  const noticeMessage = notice && (
    <p
      role="status"
      aria-live="polite"
      className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800"
    >
      {notice}
    </p>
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
              Phone Numbers
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Manage phone numbers linked to your client account.
            </p>
          </div>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-text-muted">
          Phone management is currently a frontend preview. Changes are not
          saved, and SMS verification is not connected.
        </p>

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
                          {phone.number}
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
                          onClick={handleVerifyPhone}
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
              label="Phone Number"
              value={newPhone}
              onChange={setNewPhone}
            />
            {noticeMessage}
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
          <>
            {noticeMessage}

            {canAddPhone ? (
              <Button
                type="button"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setNotice(null);
                  setAddingPhone(true);
                }}
              >
                Add Phone Number
              </Button>
            ) : (
              <p className="mt-4 text-sm text-text-muted">
                Maximum of {MAX_PHONES} phone numbers reached.
              </p>
            )}
          </>
        )}

        {hasUnverifiedPhone && (
          <p className="mt-2 text-sm text-text-muted">
            Phone verification is not connected yet.
          </p>
        )}
      </Card>

      <DeleteConfirmationModal
        open={phoneToDelete !== null}
        itemName={phoneToDelete?.number ?? ''}
        itemType="phone number"
        warningMessage="This removes the phone number from this frontend preview only. No account data will be changed."
        confirmLabel="Delete phone"
        onConfirm={handleDeleteConfirm}
        onClose={() => setPhoneToDelete(null)}
      />
    </>
  );
}
