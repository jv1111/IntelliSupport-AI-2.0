'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

import {
  changePasswordSchema,
  type ChangePasswordValues,
} from '@intellisupport/validations/auth';

import { Button, Card, FormikInput } from '@intellisupport/ui';

export interface ChangePasswordFormProps {
  onUpdatePassword: (
    currentPassword: string,
    newPassword: string,
  ) => void | Promise<void>;
}

const initialValues: ChangePasswordValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function validateChangePassword(
  values: ChangePasswordValues,
): FormikErrors<ChangePasswordValues> {
  const result = changePasswordSchema.safeParse(values);

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<ChangePasswordValues>>(
    (errors, issue) => {
      const field = issue.path[0];

      if (
        (field === 'currentPassword' ||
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
  onUpdatePassword,
}: ChangePasswordFormProps) {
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
            Update your login credentials.
          </p>
        </div>
      </div>

      <Formik
        initialValues={initialValues}
        validate={validateChangePassword}
        onSubmit={async (values, { resetForm, setStatus }) => {
          setStatus(undefined);

          try {
            await onUpdatePassword(values.currentPassword, values.newPassword);
            resetForm();
          } catch (error) {
            setStatus(
              error instanceof Error
                ? error.message
                : 'Unable to update your password. Please try again.',
            );
          }
        }}
      >
        {({ isSubmitting, status, setStatus }) => (
          <Form
            className="flex flex-col gap-4"
            onChange={() => setStatus(undefined)}
          >
            <FormikInput
              id="account-current-password"
              name="currentPassword"
              label="Current Password"
              type="password"
              autoComplete="current-password"
              showPasswordIcon={<Eye size={16} aria-hidden="true" />}
              hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
            />
            <FormikInput
              id="account-new-password"
              name="newPassword"
              label="New Password"
              type="password"
              autoComplete="new-password"
              placeholder="Enter new password"
              showPasswordIcon={<Eye size={16} aria-hidden="true" />}
              hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
            />
            <FormikInput
              id="account-confirm-password"
              name="confirmPassword"
              label="Confirm New Password"
              type="password"
              autoComplete="new-password"
              placeholder="Confirm new password"
              showPasswordIcon={<Eye size={16} aria-hidden="true" />}
              hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
            />

            {typeof status === 'string' && status ? (
              <p role="alert" className="text-xs text-feedback-danger-strong">
                {status}
              </p>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </Form>
        )}
      </Formik>
    </Card>
  );
}
