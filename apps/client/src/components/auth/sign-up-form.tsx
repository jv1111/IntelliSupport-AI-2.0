'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { Eye, EyeOff, Lock, User } from 'lucide-react';

import {
  signUpSchema,
  type SignUpValues,
} from '@intellisupport/validations/auth';

import { Button, FormikInput } from '@intellisupport/ui';

type ClientSignUpValues = Pick<SignUpValues, 'username' | 'password'>;

interface SignUpFormProps {
  onSubmit?: (values: ClientSignUpValues) => void | Promise<void>;
}

const clientSignUpSchema = signUpSchema.omit({ storeName: true });

const initialValues: ClientSignUpValues = {
  username: '',
  password: '',
};

function validateSignUp(
  values: ClientSignUpValues,
): FormikErrors<ClientSignUpValues> {
  const result = clientSignUpSchema.safeParse(values);

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<ClientSignUpValues>>(
    (errors, issue) => {
      const field = issue.path[0];

      if ((field === 'username' || field === 'password') && !errors[field]) {
        errors[field] = issue.message;
      }

      return errors;
    },
    {},
  );
}

export function SignUpForm({ onSubmit }: SignUpFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validate={validateSignUp}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);

        try {
          await onSubmit?.(clientSignUpSchema.parse(values));
        } catch (error) {
          setStatus(
            error instanceof Error
              ? error.message
              : 'Unable to create your account. Please try again.',
          );
        }
      }}
    >
      {({ isSubmitting, status, setStatus }) => (
        <Form
          className="flex flex-col gap-5"
          onChange={() => setStatus(undefined)}
        >
          <FormikInput
            id="auth-username"
            name="username"
            label="Username"
            type="text"
            placeholder="Enter your username"
            autoComplete="username"
            leadingIcon={<User size={16} className="text-text-subtle" />}
          />

          <FormikInput
            id="auth-password"
            name="password"
            label="Password"
            type="password"
            placeholder="Enter your password"
            autoComplete="new-password"
            leadingIcon={<Lock size={16} className="text-text-subtle" />}
            showPasswordIcon={<Eye size={16} aria-hidden="true" />}
            hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
          />

          {typeof status === 'string' && status ? (
            <p role="alert" className="text-xs text-feedback-danger-strong">
              {status}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            className="mt-2"
            disabled={isSubmitting}
          >
            Create Account
          </Button>
        </Form>
      )}
    </Formik>
  );
}
