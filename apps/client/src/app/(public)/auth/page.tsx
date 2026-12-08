import { Suspense } from 'react';
import { AuthForm } from '@/components/auth/auth-form';

export default function AuthPage() {
  return (
    <Suspense fallback={<main className="min-h-svh" />}>
      <AuthForm />
    </Suspense>
  );
}
