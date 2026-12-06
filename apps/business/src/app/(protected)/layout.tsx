import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getBusinessSession } from '@/services/auth/get-business-session';

export const instant = false;

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getBusinessSession();

  if (!user) {
    redirect('/auth');
  }

  return children;
}
