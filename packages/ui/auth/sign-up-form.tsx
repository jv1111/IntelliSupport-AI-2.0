'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { Eye, EyeOff, Lock, Store, User } from 'lucide-react';

import {
  signUpSchema,
  type SignUpValues,
} from '@intellisupport/validations/auth';

import { Button } from '../actions/button';
import { FormikInput } from '../forms/formik-input';

interface SignUpFormProps {
  onSubmit?: (values: SignUpValues) => void | Promise<void>;
}

const initialValues: SignUpValues = {
  username: '',
  storeName: '',
  password: '',
};

function validateSignUp(values: SignUpValues): FormikErrors<SignUpValues> {
  const result = signUpSchema.safeParse(values);

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<SignUpValues>>(
    (errors, issue) => {
      const field = issue.path[0];

      if (
        (field === 'username' ||
          field === 'storeName' ||
          field === 'password') &&
        !errors[field]
      ) {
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
          await onSubmit?.(signUpSchema.parse(values));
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
            id="auth-store-name"
            name="storeName"
            label="Store Name"
            type="text"
            placeholder="Enter your store name"
            leadingIcon={<Store size={16} className="text-text-subtle" />}
          />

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
            <span>
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </span>
          </Button>
        </Form>
      )}
    </Formik>
  );
}
