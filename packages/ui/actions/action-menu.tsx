import type { ReactNode } from 'react';

import { Card } from '../display/card';

export type ActionMenuItemVariant = 'default' | 'danger';

export interface ActionMenuItem {
  key: string;
  label: string;
  group?: string;
  icon?: ReactNode;
  variant?: ActionMenuItemVariant;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  onItemClick: (item: ActionMenuItem) => void;
  ariaLabel?: string;
  className?: string;
}

const containerClassName =
  'absolute right-2.5 bottom-full mb-1.5 left-2.5 z-20 p-1';

const actionClassName =
  'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none';

const variantClasses: Record<ActionMenuItemVariant, string> = {
  default:
    'font-medium text-text-secondary hover:bg-surface-subtle hover:text-text-primary',
  danger: 'font-medium text-feedback-danger-strong hover:bg-surface-subtle',
};

export function ActionMenu({
  items,
  onItemClick,
  ariaLabel = 'Actions',
  className,
}: ActionMenuProps) {
  return (
    <Card
      variant="panel"
      role="menu"
      aria-label={ariaLabel}
      className={[containerClassName, className].filter(Boolean).join(' ')}
    >
      {items.map((item, index) => {
        const variant = item.variant ?? 'default';
        const hasGroupDivider =
          index > 0 && item.group !== items[index - 1].group;

        return (
          <button
            key={item.key}
            type="button"
            role="menuitem"
            onClick={() => onItemClick(item)}
            className={[
              actionClassName,
              hasGroupDivider ? 'ui-divider-border-t mt-1 pt-2' : '',
              variantClasses[variant],
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {item.icon && (
              <span
                className={
                  variant === 'danger'
                    ? 'text-feedback-danger-strong'
                    : 'text-text-subtle'
                }
                aria-hidden="true"
              >
                {item.icon}
              </span>
            )}
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </Card>
  );
}
