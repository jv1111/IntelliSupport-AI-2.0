'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock } from 'lucide-react';

import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from '@intellisupport/validations/auth';
import { Button, FormikInput } from '@intellisupport/ui';

interface ResetPasswordFormProps {
  token: string;
  onResetPassword: (
    token: string,
    values: ResetPasswordValues,
  ) => Promise<
    | { success: true; data: { success: true } }
    | { success: false; message: string }
  >;
}

const initialValues: ResetPasswordValues = {
  newPassword: '',
  confirmPassword: '',
};

function validateResetPassword(
  values: ResetPasswordValues,
): FormikErrors<ResetPasswordValues> {
  const result = resetPasswordSchema.safeParse(values);

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<ResetPasswordValues>>(
    (errors, issue) => {
      const field = issue.path[0];

      if (
        (field === 'newPassword' || field === 'confirmPassword') &&
        !errors[field]
      ) {
        errors[field] = issue.message;
      }

      return errors;
    },
    {},
  );
}

export function ResetPasswordForm({
  token,
  onResetPassword,
}: ResetPasswordFormProps) {
  const router = useRouter();

  return (
    <Formik
      initialValues={initialValues}
      validate={validateResetPassword}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);

        const result = await onResetPassword(token, values);

        if (!result.success) {
          setStatus(result.message);
          return;
        }

        router.replace('/auth');
      }}
    >
      {({ isSubmitting, status, setStatus }) => (
        <Form
          className="flex flex-col gap-5"
          onChange={() => setStatus(undefined)}
        >
          <FormikInput
            id="reset-password-new"
            name="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter your new password"
            leadingIcon={<Lock size={16} className="text-text-subtle" />}
            showPasswordIcon={<Eye size={16} aria-hidden="true" />}
            hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
          />

          <FormikInput
            id="reset-password-confirm"
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm your new password"
            leadingIcon={<Lock size={16} className="text-text-subtle" />}
            showPasswordIcon={<Eye size={16} aria-hidden="true" />}
            hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
          />

          <p className="text-xs leading-relaxed text-text-muted">
            Your password must be at least 8 characters and contain at least one
            letter and one number.
          </p>

          {typeof status === 'string' && status ? (
            <p role="alert" className="text-sm text-feedback-danger-strong">
              {status}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Updating password...' : 'Reset password'}
          </Button>
        </Form>
      )}
    </Formik>
  );
}
