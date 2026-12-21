'use client';

import { ChevronDown, User } from 'lucide-react';

import {
  ActionMenu,
  type ActionMenuItem,
  type ActionMenuPlacement,
} from '../actions/action-menu';
import { useProfileMenu } from '../hooks/use-profile-menu';

export interface ProfileMenuProps {
  username: string;
  subtitle: string;
  items: ActionMenuItem[];
  onItemClick: (item: ActionMenuItem) => void;
  placement?: ActionMenuPlacement;
  className?: string;
}

export function ProfileMenu({
  username,
  subtitle,
  items,
  onItemClick,
  placement,
  className,
}: ProfileMenuProps) {
  const { profileOpen, setProfileOpen, dropdownRef } = useProfileMenu();

  const handleItemClick = (item: ActionMenuItem) => {
    setProfileOpen(false);
    onItemClick(item);
  };

  return (
    <div
      ref={dropdownRef}
      className={['relative', className].filter(Boolean).join(' ')}
    >
      {profileOpen && (
        <ActionMenu
          ariaLabel="Profile menu"
          items={items}
          placement={placement}
          onItemClick={handleItemClick}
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
              {subtitle}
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
  );
}
