'use client';

import { useState } from 'react';

import { Form, Formik, type FormikErrors } from 'formik';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

import {
  changePasswordSchema,
  resetPasswordSchema,
  type ChangePasswordValues,
} from '@intellisupport/validations/auth';

import {
  Button,
  Card,
  ErrorMessage,
  FormikInput,
  SuccessMessage,
} from '@intellisupport/ui';

interface ChangePasswordFormProps {
  hasPassword: boolean;
  onUpdatePassword: (
    currentPassword: string | undefined,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<void>;
}

const initialValues: ChangePasswordValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function validateChangePassword(
  values: ChangePasswordValues,
  hasPassword: boolean,
): FormikErrors<ChangePasswordValues> {
  const result = hasPassword
    ? changePasswordSchema.safeParse(values)
    : resetPasswordSchema.safeParse({
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<ChangePasswordValues>>(
    (errors, issue) => {
      const field = issue.path[0];

      if (
        ((hasPassword && field === 'currentPassword') ||
          field === 'newPassword' ||
          field === 'confirmPassword') &&
        !errors[field]
      ) {
        errors[field] = issue.message;
      }

      return errors;
    },
    {},
  );
}

export function ChangePasswordForm({
  hasPassword: initialHasPassword,
  onUpdatePassword,
}: ChangePasswordFormProps) {
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  return (
    <Card
      variant="panel"
      className="h-full p-5 md:p-6"
      aria-labelledby="change-password-heading"
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <ShieldCheck size={19} aria-hidden="true" />
        </span>

        <div>
          <h2
            id="change-password-heading"
            className="text-base font-semibold text-text-primary"
          >
            Security &amp; Password
          </h2>

          <p className="mt-0.5 text-sm text-text-muted">
            {hasPassword
              ? 'Manage your account password.'
              : 'Add a password to your account for another way to sign in.'}
          </p>
        </div>
      </div>

      <Formik
        initialValues={initialValues}
        validate={(values) => validateChangePassword(values, hasPassword)}
        onSubmit={async (values, { resetForm, setStatus }) => {
          setStatus(undefined);

          try {
            await onUpdatePassword(
              hasPassword ? values.currentPassword : undefined,
              values.newPassword,
              values.confirmPassword,
            );
            setHasPassword(true);
            resetForm();
            setStatus({
              type: 'success',
              message: hasPassword
                ? 'Password updated successfully.'
                : 'Password added successfully.',
            });
          } catch (error) {
            setStatus({
              type: 'error',
              message:
                error instanceof Error
                  ? error.message
                  : 'Unable to update your password. Please try again.',
            });
          }
        }}
      >
        {({ isSubmitting, status, setStatus }) => (
          <Form
            className="flex flex-col gap-4"
            onChange={() => setStatus(undefined)}
          >
            {hasPassword && (
              <FormikInput
                id="client-current-password"
                name="currentPassword"
                label="Current Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter current password"
                showPasswordIcon={<Eye size={16} aria-hidden="true" />}
                hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
              />
            )}

            <FormikInput
              id="client-new-password"
              name="newPassword"
              label="New Password"
              type="password"
              autoComplete="new-password"
              placeholder="Enter new password"
              showPasswordIcon={<Eye size={16} aria-hidden="true" />}
              hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
            />

            <FormikInput
              id="client-confirm-password"
              name="confirmPassword"
              label={hasPassword ? 'Confirm New Password' : 'Confirm Password'}
              type="password"
              autoComplete="new-password"
              placeholder="Confirm new password"
              showPasswordIcon={<Eye size={16} aria-hidden="true" />}
              hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
            />

            {status?.type === 'success' ? (
              <SuccessMessage message={status.message} />
            ) : (
              <ErrorMessage
                message={status?.type === 'error' ? status.message : undefined}
                variant="inline"
              />
            )}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting
                  ? hasPassword
                    ? 'Updating...'
                    : 'Adding...'
                  : hasPassword
                    ? 'Update Password'
                    : 'Add Password'}
              </Button>
            </div>
          </Form>
        )}
      </Formik>
    </Card>
  );
}
