'use client';

import { Form, Formik, type FormikErrors } from 'formik';
import { Mail } from 'lucide-react';

import { Button, FormikInput } from '@intellisupport/ui';

interface EmailValues {
  email: string;
}

interface RequestCodeResult {
  success: true;
  data: {
    challengeId: string;
    message: string;
  };
}

interface RequestCodeError {
  success: false;
  message: string;
}

interface ForgotPasswordEmailFormProps {
  onSubmit: (email: string) => Promise<RequestCodeResult | RequestCodeError>;
}

const initialValues: EmailValues = {
  email: '',
};

function validateEmail(values: EmailValues): FormikErrors<EmailValues> {
  const email = values.email.trim();

  if (!email) {
    return { email: 'Email address is required' };
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { email: 'Enter a valid email address' };
  }

  return {};
}

export function ForgotPasswordEmailForm({
  onSubmit,
}: ForgotPasswordEmailFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validate={validateEmail}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);
        const result = await onSubmit(values.email.trim());

        if (!result.success) {
          setStatus(result.message);
        }
      }}
    >
      {({ isSubmitting, status, setStatus }) => (
        <Form
          className="flex flex-col gap-5"
          onChange={() => setStatus(undefined)}
        >
          <FormikInput
            id="forgot-password-email"
            name="email"
            label="Email address"
            type="email"
            placeholder="Enter your verified business email"
            autoComplete="email"
            leadingIcon={<Mail size={16} className="text-text-subtle" />}
          />

          {typeof status === 'string' && status ? (
            <p
              role="alert"
              className="rounded-lg border border-feedback-danger/30 bg-feedback-danger/10 px-3 py-2 text-sm text-feedback-danger-strong"
            >
              {status}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending code...' : 'Continue'}
          </Button>
        </Form>
      )}
    </Formik>
  );
}
