import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { BusinessSidebar } from '@/components/business-sidebar';
import { getBusinessSession } from '@/services/auth/get-business-session';
import { logoutBusinessAccount } from '@/services/auth/logout-business';

export const instant = false;

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getBusinessSession({ includeStore: true });

  if (!user) {
    redirect('/auth');
  }

  return (
    <div className="flex h-screen w-full text-text-primary">
      <BusinessSidebar
        username={user.username}
        storeName={user.storeName ?? user.username}
        onLogout={logoutBusinessAccount}
      />
      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
