'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { Brand, NavigationItem } from '@intellisupport/ui';

const NAV_ITEMS = [
  { label: 'Saved Products/Services', href: '/saved-products-services' },
  { label: 'Tickets', href: '/tickets' },
  { label: 'Conversations', href: '/conversations' },
] as const;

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

export function ClientTopbar() {
  const pathname = usePathname();
  const selectedStoreName = useSyncExternalStore(
    subscribeToSelectedStore,
    getSelectedStoreSnapshot,
    getServerSelectedStoreSnapshot,
  );

  if (pathname === '/' || pathname.startsWith('/auth')) {
    return null;
  }

  const isStoreFrontActive = pathname === '/' || pathname.startsWith('/store/');

  const storeFrontHref =
    pathname.startsWith('/store/') &&
    pathname.split('/').filter(Boolean).length > 1
      ? pathname
      : `/store/${encodeURIComponent(selectedStoreName ?? 'Whole Foods Market')}`;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto grid max-w-350 grid-cols-1 items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-6 sm:px-6">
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
            <li className="shrink-0">
              <Link
                href={storeFrontHref}
                aria-current={isStoreFrontActive ? 'page' : undefined}
                className="block rounded-lg focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
              >
                <NavigationItem active={isStoreFrontActive} variant="topbar">
                  Store Front
                </NavigationItem>
              </Link>
            </li>

            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className="block rounded-lg focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
                  >
                    <NavigationItem active={isActive} variant="topbar">
                      {item.label}
                    </NavigationItem>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          aria-label="Account navigation"
          className="flex shrink-0 items-center gap-1 justify-self-end whitespace-nowrap"
        >
          <Link
            href="/auth?mode=signin"
            className="rounded-md px-2 py-1 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
          >
            Sign In
          </Link>

          <span aria-hidden="true" className="text-text-subtle">
            |
          </span>

          <Link
            href="/auth?mode=signup"
            className="rounded-md px-2 py-1 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </header>
  );
}
