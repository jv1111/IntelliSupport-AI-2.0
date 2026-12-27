'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Sparkles, UserRound } from 'lucide-react';
import {
  Brand,
  LogoutConfirmationModal,
  NavigationItem,
  ProfileMenu,
  type ActionMenuItem,
  type LogoutConfirmationModalProps,
} from '@intellisupport/ui';

interface ClientTopbarProps {
  username?: string;
  onLogout?: LogoutConfirmationModalProps['onLogout'];
}

const SELECTED_STORE_CHANGE_EVENT = 'selected-store-change';

function subscribeToSelectedStore(onStoreChange: () => void) {
  window.addEventListener(SELECTED_STORE_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener(SELECTED_STORE_CHANGE_EVENT, onStoreChange);
  };
}

function getSelectedStoreSnapshot() {
  return window.sessionStorage.getItem('selectedStoreName');
}

function getServerSelectedStoreSnapshot() {
  return null;
}

function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ClientTopbar({ username, onLogout }: ClientTopbarProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  const selectedStoreName = useSyncExternalStore(
    subscribeToSelectedStore,
    getSelectedStoreSnapshot,
    getServerSelectedStoreSnapshot,
  );

  const isAuthenticated = Boolean(username && onLogout && !isLoggedOut);

  if (pathname === '/' || pathname.startsWith('/auth')) {
    return null;
  }

  const isStoreFrontActive = pathname.startsWith('/store/');
  const pathSegments = pathname.split('/').filter(Boolean);
  const firstSegment = pathSegments[0];
  const secondSegment = pathSegments[1];

  const routeStoreName =
    firstSegment === 'conversations'
      ? pathSegments.length > 2
        ? pathSegments[2]
        : secondSegment
      : ['store', 'saved-products-services', 'tickets'].includes(
            firstSegment ?? '',
          )
        ? secondSegment
        : secondSegment === 'auth'
          ? firstSegment
          : null;

  const storeName = routeStoreName
    ? decodeURIComponent(routeStoreName)
    : (selectedStoreName ?? 'Whole Foods Market');

  const storeFrontHref = isStoreFrontActive
    ? pathname
    : `/store/${encodeURIComponent(storeName)}`;

  const storeSlugSegment = storeFrontHref.split('/').filter(Boolean)[1];
  const storeSlug = storeSlugSegment
    ? decodeURIComponent(storeSlugSegment)
    : '';
  const authHref = storeSlug
    ? `/${encodeURIComponent(storeSlug)}/auth`
    : '/auth';

  const navItems = [
    { label: 'Store Front', href: storeFrontHref, active: isStoreFrontActive },
    {
      label: 'Saved Products/Services',
      href: `/saved-products-services/${encodeURIComponent(storeName)}`,
      active: isPathActive(pathname, '/saved-products-services'),
    },
    {
      label: 'Tickets',
      href: `/tickets/${encodeURIComponent(storeName)}`,
      active: isPathActive(pathname, '/tickets'),
    },
    {
      label: 'Messages',
      href: `/conversations/${encodeURIComponent(storeName)}`,
      active: isPathActive(pathname, '/conversations'),
    },
  ];

  return (
    <>
      <header className="ui-divider-border-b sticky top-0 z-40 bg-surface/95 backdrop-blur">
        <div className="client-container grid grid-cols-1 items-center gap-3 py-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
          <Link
            href="/"
            aria-label="IntelliSupport home"
            className="w-fit shrink-0 rounded-lg focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
          >
            <Brand
              icon={
                <Sparkles
                  size={16}
                  className="text-text-inverse"
                  aria-hidden="true"
                />
              }
            />
          </Link>

          <nav
            aria-label="Main navigation"
            className="w-full min-w-0 sm:w-auto sm:justify-self-center"
          >
            <ul className="flex list-none items-center justify-center gap-1 overflow-x-auto">
              {navItems.map((item) => (
                <li key={item.label} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className="block rounded-lg focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
                  >
                    <NavigationItem active={item.active} variant="topbar">
                      {item.label}
                    </NavigationItem>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div
            aria-label="Account navigation"
            className="flex shrink-0 items-center justify-self-end whitespace-nowrap"
          >
            {isAuthenticated && username ? (
              <ProfileMenu
                username={username}
                subtitle="Client Account"
                items={
                  [
                    {
                      key: 'account',
                      label: 'My Account',
                      group: 'account',
                      icon: <UserRound size={15} />,
                    },
                    {
                      key: 'logout',
                      label: 'Logout',
                      group: 'session',
                      icon: <LogOut size={15} />,
                      variant: 'danger',
                    },
                  ] as ActionMenuItem[]
                }
                onItemClick={(item) => {
                  if (item.key === 'account') {
                    router.push('/account');
                  } else if (item.key === 'logout') {
                    setLogoutModalOpen(true);
                  }
                }}
                placement="bottom"
                className="min-w-40"
              />
            ) : (
              <div className="flex items-center gap-1">
                <Link
                  href={`${authHref}?mode=signin`}
                  className="rounded-md px-2 py-1 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
                >
                  Sign In
                </Link>

                <span aria-hidden="true" className="text-text-subtle">
                  |
                </span>

                <Link
                  href={`${authHref}?mode=signup`}
                  className="rounded-md px-2 py-1 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {username && onLogout ? (
        <LogoutConfirmationModal
          open={logoutModalOpen}
          description="You will need to sign in again to access your client account."
          onLogout={onLogout}
          onSuccess={() => {
            setIsLoggedOut(true);
          }}
          onClose={() => setLogoutModalOpen(false)}
        />
      ) : null}
    </>
  );
}
