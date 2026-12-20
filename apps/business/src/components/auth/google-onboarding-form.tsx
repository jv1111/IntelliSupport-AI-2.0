'use client';

import { useRouter } from 'next/navigation';
import { Form, Formik, type FormikErrors } from 'formik';
import { Store, User } from 'lucide-react';

import {
  signUpSchema,
  type SignUpValues,
} from '@intellisupport/validations/auth';

import { Button, Card, FormikInput } from '@intellisupport/ui';

type GoogleOnboardingValues = Pick<SignUpValues, 'username' | 'storeName'>;

interface GoogleOnboardingFormProps {
  onSubmit: (
    values: GoogleOnboardingValues,
  ) => Promise<{ success: true } | { success: false; message: string }>;
}

const onboardingSchema = signUpSchema.pick({
  username: true,
  storeName: true,
});

const initialValues: GoogleOnboardingValues = {
  username: '',
  storeName: '',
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
      const field = issue.path[0];

      if ((field === 'username' || field === 'storeName') && !errors[field]) {
        errors[field] = issue.message;
      }

      return errors;
    },
    {},
  );
}

export function GoogleOnboardingForm({ onSubmit }: GoogleOnboardingFormProps) {
  const router = useRouter();

  return (
    <Card className="w-full max-w-110 p-8 shadow-auth-card max-sm:px-5 max-sm:py-7">
      <div className="mb-7">
        <p className="mb-2 text-xs font-semibold tracking-widest text-brand-600 uppercase">
          Business onboarding
        </p>

        <h1 className="mb-2 text-2xl font-bold tracking-tight text-text-primary">
          Complete your account
        </h1>

        <p className="text-sm leading-relaxed text-text-muted">
          Set up your username and store name to finish creating your
          IntelliSupport business account.
        </p>
      </div>

      <Formik
        initialValues={initialValues}
        validate={validateOnboarding}
        onSubmit={async (values, { setStatus }) => {
          setStatus(undefined);

          try {
            const result = await onSubmit(onboardingSchema.parse(values));

            if (!result.success) {
              setStatus(result.message);
              return;
            }

            router.replace('/');
            router.refresh();
          } catch (error) {
            setStatus(
              error instanceof Error
                ? error.message
                : 'Unable to complete your business setup. Please try again.',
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
              id="google-onboarding-store-name"
              name="storeName"
              label="Store Name"
              type="text"
              placeholder="Enter your store name"
              leadingIcon={<Store size={16} className="text-text-subtle" />}
            />

            <FormikInput
              id="google-onboarding-username"
              name="username"
              label="Username"
              type="text"
              placeholder="Enter your username"
              autoComplete="username"
              leadingIcon={<User size={16} className="text-text-subtle" />}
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
              className="mt-2"
              disabled={isSubmitting}
            >
              <span>
                {isSubmitting ? 'Completing setup...' : 'Complete Setup'}
              </span>
            </Button>
          </Form>
        )}
      </Formik>
    </Card>
  );
}
