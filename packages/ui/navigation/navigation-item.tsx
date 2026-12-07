import type { ReactNode } from 'react';

export type NavigationItemVariant = 'sidebar' | 'topbar';

export interface NavigationItemProps {
  active?: boolean;
  children: ReactNode;
  disabled?: boolean;
  icon?: ReactNode;
  variant?: NavigationItemVariant;
}

const styles: Record<
  NavigationItemVariant,
  {
    base: string;
    active: string;
    inactive: string;
    disabled: string;
    icon: string;
    iconActive: string;
    iconInactive: string;
  }
> = {
  sidebar: {
    base: 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150',
    active: 'bg-brand-600 font-semibold text-text-inverse',
    inactive:
      'font-medium text-text-secondary hover:bg-surface-subtle hover:text-text-primary',
    disabled: 'cursor-not-allowed font-medium text-text-subtle',
    icon: 'inline-flex shrink-0 items-center justify-center transition-colors duration-150',
    iconActive: 'text-text-inverse',
    iconInactive: 'text-text-subtle group-hover:text-text-secondary',
  },
  topbar: {
    base: 'flex items-center rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors duration-150',
    active: 'bg-brand-600 font-semibold text-text-inverse',
    inactive:
      'font-medium text-text-secondary hover:bg-surface-subtle hover:text-text-primary',
    disabled: 'cursor-not-allowed font-medium text-text-subtle',
    icon: 'inline-flex shrink-0 items-center justify-center',
    iconActive: 'text-text-inverse',
    iconInactive: 'text-text-subtle',
  },
};

export function NavigationItem({
  active = false,
  children,
  disabled = false,
  icon,
  variant = 'sidebar',
}: NavigationItemProps) {
  const itemStyles = styles[variant];

  return (
    <span
      aria-disabled={disabled || undefined}
      className={[
        itemStyles.base,
        disabled
          ? itemStyles.disabled
          : active
            ? itemStyles.active
            : itemStyles.inactive,
      ].join(' ')}
    >
      {icon && (
        <span
          className={[
            itemStyles.icon,
            active ? itemStyles.iconActive : itemStyles.iconInactive,
          ].join(' ')}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <span className="truncate">{children}</span>
    </span>
  );
}
