import { Suspense } from 'react';
import { AuthForm } from '@/components/auth/auth-form';
import { loginClientAccount } from '@/services/auth/login-client';
import { registerClientAccount } from '@/services/auth/register-client';

export default function AuthPage() {
  return (
    <Suspense fallback={<main className="min-h-svh" />}>
      <AuthForm
        onLogin={loginClientAccount}
        onRegister={registerClientAccount}
      />
    </Suspense>
  );
}
