'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot,
  FlaskConical,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Package,
  Receipt,
  Sparkles,
  Store,
  User,
} from 'lucide-react';

import {
  Brand,
  LogoutConfirmationModal,
  NavigationItem,
  ProfileMenu,
  type ActionMenuItem,
  type LogoutConfirmationModalProps,
} from '@intellisupport/ui';
import {
  useBusinessSidebar,
  type BusinessSidebarNavKey,
} from '@/hooks/use-business-sidebar';

interface BusinessSidebarNavItem {
  key: BusinessSidebarNavKey;
  label: string;
  href: string;
}

export interface BusinessSidebarProps {
  username: string;
  storeName: string;
  onLogout: LogoutConfirmationModalProps['onLogout'];
}

const PRIMARY_NAV_ITEMS: BusinessSidebarNavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/' },
  { key: 'conversations', label: 'Messages', href: '/conversations' },
  {
    key: 'support-tickets',
    label: 'Support Tickets',
    href: '/support-tickets',
  },
];

const WORKSPACE_NAV_ITEMS: BusinessSidebarNavItem[] = [
  { key: 'products', label: 'Products', href: '/products' },
  { key: 'knowledge', label: 'Knowledge', href: '/knowledge' },
  { key: 'bot-manager', label: 'Bot Manager', href: '/bot-manager' },
  { key: 'playground', label: 'Playground', href: '/playground' },
  { key: 'samples', label: 'Samples', href: '/samples' },
];

const PROFILE_MENU_ITEMS: ActionMenuItem[] = [
  {
    key: 'my-account',
    label: 'My Account',
    group: 'account',
    icon: <User size={15} />,
  },
  {
    key: 'linked-store',
    label: 'Linked Store',
    group: 'account',
    icon: <Store size={15} />,
  },
  {
    key: 'bills',
    label: 'Bills',
    group: 'account',
    icon: <Receipt size={15} />,
  },
  {
    key: 'logout',
    label: 'Logout',
    group: 'session',
    icon: <LogOut size={15} />,
    variant: 'danger',
  },
];

const PROFILE_MENU_ROUTES: Record<string, string> = {
  'my-account': '/account',
  'linked-store': '/linked-store',
  bills: '/bills',
};

const NAV_ICONS: Record<BusinessSidebarNavKey, ReactNode> = {
  dashboard: <LayoutDashboard size={18} aria-hidden="true" />,
  conversations: <MessageSquare size={18} aria-hidden="true" />,
  'support-tickets': <LifeBuoy size={18} aria-hidden="true" />,
  products: <Package size={18} aria-hidden="true" />,
  knowledge: <Bot size={18} aria-hidden="true" />,
  'bot-manager': <Sparkles size={18} aria-hidden="true" />,
  playground: <FlaskConical size={18} aria-hidden="true" />,
  samples: <FlaskConical size={18} aria-hidden="true" />,
};

export function BusinessSidebar({
  username,
  storeName,
  onLogout,
}: BusinessSidebarProps) {
  const router = useRouter();
  const activeKey = useBusinessSidebar();

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleProfileMenuItemClick = (item: ActionMenuItem) => {
    if (item.key === 'logout') {
      setLogoutModalOpen(true);
      return;
    }

    const route = PROFILE_MENU_ROUTES[item.key];

    if (route) {
      router.push(route);
    }
  };

  const renderNavItem = (item: BusinessSidebarNavItem) => {
    const isActive = item.key === activeKey;

    return (
      <li key={item.key}>
        <Link
          href={item.href}
          className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
          aria-current={isActive ? 'page' : undefined}
        >
          <NavigationItem
            active={isActive}
            icon={NAV_ICONS[item.key]}
            variant="sidebar"
          >
            {item.label}
          </NavigationItem>
        </Link>
      </li>
    );
  };

  return (
    <>
      <aside
        aria-label="Primary sidebar"
        className="ui-divider-border-r flex h-screen w-60 shrink-0 flex-col justify-between bg-surface text-text-primary"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
          <div className="ui-divider-border-b mb-5 px-1.5 pb-4">
            <Brand
              name={storeName}
              tagline="IntelliSupport"
              className="gap-2.5 [&_>div:first-child]:h-8 [&_>div:first-child]:w-8 [&_>div:first-child]:rounded-lg [&_>div:first-child]:bg-brand-600 [&_>div:first-child]:bg-none [&_>div:first-child]:shadow-none [&_>div:last-child>div:first-child]:text-sm [&_>div:last-child>div:last-child]:normal-case"
              icon={
                <Sparkles
                  size={15}
                  className="text-text-inverse"
                  aria-hidden="true"
                />
              }
            />
          </div>

          <nav aria-label="Main navigation" className="flex flex-col gap-5">
            <div>
              <p className="mb-1.5 px-2.5 text-2xs font-medium tracking-wide text-text-subtle uppercase">
                Overview
              </p>
              <ul className="flex list-none flex-col gap-0.5">
                {PRIMARY_NAV_ITEMS.map(renderNavItem)}
              </ul>
            </div>

            <div className="ui-divider-border-t pt-4">
              <p className="mb-1.5 px-2.5 text-2xs font-medium tracking-wide text-text-subtle uppercase">
                Workspace
              </p>
              <ul className="flex list-none flex-col gap-0.5">
                {WORKSPACE_NAV_ITEMS.map(renderNavItem)}
              </ul>
            </div>
          </nav>
        </div>

        <ProfileMenu
          username={username}
          subtitle="Business Workspace"
          items={PROFILE_MENU_ITEMS}
          onItemClick={handleProfileMenuItemClick}
          className="ui-divider-border-t bg-surface p-2.5"
        />
      </aside>

      <LogoutConfirmationModal
        open={logoutModalOpen}
        description="You will need to sign in again to access your business workspace."
        onLogout={onLogout}
        onSuccess={() => router.replace('/auth')}
        onClose={() => setLogoutModalOpen(false)}
      />
    </>
  );
}
