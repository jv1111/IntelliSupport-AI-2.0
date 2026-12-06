import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { BusinessSidebar } from '@/components/business-sidebar';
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

  return (
    <div className="flex min-h-screen w-full bg-canvas text-text-primary">
      <BusinessSidebar username={user.username} />
      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
