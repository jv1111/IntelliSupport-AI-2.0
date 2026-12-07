'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot,
  ChevronDown,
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
  ActionMenu,
  Brand,
  ConfirmationModal,
  NavigationItem,
  type ActionMenuItem,
} from '@intellisupport/ui';
import {
  useBusinessSidebar,
  type BusinessSidebarNavKey,
} from '@/hooks/use-business-sidebar';
import { useBusinessSidebarProfileMenu } from '@/hooks/use-business-sidebar-profile-menu';
import { logoutBusinessAccount } from '@/services/auth/logout-business';

interface BusinessSidebarNavItem {
  key: BusinessSidebarNavKey;
  label: string;
  href: string;
}

export interface BusinessSidebarProps {
  username: string;
}

const PRIMARY_NAV_ITEMS: BusinessSidebarNavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/' },
  { key: 'conversations', label: 'Conversations', href: '/conversations' },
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
  { key: 'sample', label: 'Sample', href: '/sample' },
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

const NAV_ICONS: Record<BusinessSidebarNavKey, ReactNode> = {
  dashboard: <LayoutDashboard size={18} aria-hidden="true" />,
  conversations: <MessageSquare size={18} aria-hidden="true" />,
  'support-tickets': <LifeBuoy size={18} aria-hidden="true" />,
  products: <Package size={18} aria-hidden="true" />,
  knowledge: <Bot size={18} aria-hidden="true" />,
  'bot-manager': <Sparkles size={18} aria-hidden="true" />,
  playground: <FlaskConical size={18} aria-hidden="true" />,
  sample: <FlaskConical size={18} aria-hidden="true" />,
};

export function BusinessSidebar({ username }: BusinessSidebarProps) {
  const router = useRouter();
  const activeKey = useBusinessSidebar();

  const { profileOpen, setProfileOpen, dropdownRef } =
    useBusinessSidebarProfileMenu();

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogoutConfirm = async () => {
    setLogoutLoading(true);
    setLogoutError(null);

    try {
      const result = await logoutBusinessAccount();

      if (!result.success) {
        setLogoutError(result.message);
        return;
      }

      setLogoutModalOpen(false);
      router.replace('/auth');
    } catch {
      setLogoutError('Unable to log out. Please try again.');
    } finally {
      setLogoutLoading(false);
    }
  };

  const handleProfileMenuItemClick = (item: ActionMenuItem) => {
    setProfileOpen(false);

    switch (item.key) {
      case 'my-account':
        router.push('/account');
        break;
      case 'linked-store':
        router.push('/linked-store');
        break;
      case 'logout':
        setLogoutError(null);
        setLogoutModalOpen(true);
        break;
      case 'bills':
        router.push('/bills');
        break;
      default:
        break;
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
        className="flex h-screen w-60 shrink-0 flex-col justify-between border-r border-border bg-surface text-text-primary"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
          <div className="mb-5 border-b border-border-subtle px-1.5 pb-4">
            <Brand
              className="gap-2.5 [&_>div:first-child]:h-8 [&_>div:first-child]:w-8 [&_>div:first-child]:rounded-lg [&_>div:first-child]:bg-brand-600 [&_>div:first-child]:bg-none [&_>div:first-child]:shadow-none [&_>div:last-child>div:first-child]:text-sm"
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

            <div className="border-t border-border-subtle pt-4">
              <p className="mb-1.5 px-2.5 text-2xs font-medium tracking-wide text-text-subtle uppercase">
                Workspace
              </p>
              <ul className="flex list-none flex-col gap-0.5">
                {WORKSPACE_NAV_ITEMS.map(renderNavItem)}
              </ul>
            </div>
          </nav>
        </div>

        <div
          ref={dropdownRef}
          className="relative border-t border-border bg-surface p-2.5"
        >
          {profileOpen && (
            <ActionMenu
              ariaLabel="Profile menu"
              items={PROFILE_MENU_ITEMS}
              onItemClick={handleProfileMenuItemClick}
            />
          )}

          <button
            type="button"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            onClick={() => setProfileOpen((previous) => !previous)}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors duration-150 hover:border-border hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted text-text-secondary">
                <User size={15} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-text-primary">
                  {username}
                </span>
                <span className="block truncate text-xs text-text-muted">
                  Business Workspace
                </span>
              </span>
            </span>

            <ChevronDown
              size={15}
              aria-hidden="true"
              className={[
                'shrink-0 text-text-subtle transition-transform duration-150',
                profileOpen ? 'rotate-180' : '',
              ].join(' ')}
            />
          </button>
        </div>
      </aside>

      <ConfirmationModal
        open={logoutModalOpen}
        variant="danger"
        title="Log out of your account?"
        description={
          logoutError ??
          'You will need to sign in again to access your business workspace.'
        }
        confirmLabel={logoutLoading ? 'Logging out...' : 'Logout'}
        cancelLabel="Cancel"
        isLoading={logoutLoading}
        onConfirm={handleLogoutConfirm}
        onClose={() => {
          setLogoutModalOpen(false);
          setLogoutError(null);
        }}
      />
    </>
  );
}
