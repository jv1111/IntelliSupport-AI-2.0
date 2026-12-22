'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { User } from 'lucide-react';

import {
  signUpSchema,
  type SignUpValues,
} from '@intellisupport/validations/auth';

import { Button, ErrorMessage, FormikInput } from '@intellisupport/ui';
import type { CompleteGoogleClientOnboardingInput } from '@/services/auth/types';

type GoogleOnboardingValues = Pick<SignUpValues, 'username'>;

interface GoogleOnboardingFormProps {
  onSubmit: (
    values: CompleteGoogleClientOnboardingInput,
  ) => void | Promise<void>;
}

const onboardingSchema = signUpSchema.pick({ username: true });

const initialValues: GoogleOnboardingValues = {
  username: '',
};

function validateOnboarding(
  values: GoogleOnboardingValues,
): FormikErrors<GoogleOnboardingValues> {
  const result = onboardingSchema.safeParse(values);

  if (result.success) {
    return {};
  }

  return result.error.issues.reduce<FormikErrors<GoogleOnboardingValues>>(
    (errors, issue) => {
      if (issue.path[0] === 'username' && !errors.username) {
        errors.username = issue.message;
      }

      return errors;
    },
    {},
  );
}

export function GoogleOnboardingForm({ onSubmit }: GoogleOnboardingFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validate={validateOnboarding}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);

        try {
          await onSubmit(onboardingSchema.parse(values));
        } catch (error) {
          setStatus(
            error instanceof Error
              ? error.message
              : 'Unable to complete your account setup. Please try again.',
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
            id="google-auth-username"
            name="username"
            label="Username"
            type="text"
            placeholder="Choose a username"
            autoComplete="username"
            leadingIcon={<User size={16} className="text-text-subtle" />}
          />

          <ErrorMessage message={status} variant="banner" />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Completing setup...' : 'Complete Account Setup'}
          </Button>
        </Form>
      )}
    </Formik>
  );
}
