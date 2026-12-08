'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Button } from '@intellisupport/ui';

export interface PageHeaderProps {
  title: string;
  description?: string;
  button?: {
    label: string;
    href?: string;
    onClick?: () => void;
    icon?: ReactNode;
  };
}

export function PageHeader({ title, description, button }: PageHeaderProps) {
  const router = useRouter();

  return (
    <>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-text-primary">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm leading-relaxed text-text-secondary">
              {description}
            </p>
          )}
        </div>

        {button && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={button.icon}
            onClick={() => {
              if (button.onClick) {
                button.onClick();
              } else if (button.href) {
                router.push(button.href);
              }
            }}
            className="shrink-0"
          >
            {button.label}
          </Button>
        )}
      </header>
      <div
        role="separator"
        aria-orientation="horizontal"
        className="ui-divider-border-t mt-6"
      />
    </>
  );
}
