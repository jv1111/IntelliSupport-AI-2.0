import { AuthForm } from '@/components/auth/auth-form';
import { loginClientAccount } from '@/services/auth/login-client';
import { registerClientAccount } from '@/services/auth/register-client';

type StoreAuthPageProps = {
  params: Promise<{ fromSlug: string }>;
};

export default async function StoreAuthPage({ params }: StoreAuthPageProps) {
  const { fromSlug } = await params;

  return (
    <AuthForm
      fromSlug={fromSlug}
      onLogin={loginClientAccount}
      onRegister={registerClientAccount}
    />
  );
}

export const instant = false;
