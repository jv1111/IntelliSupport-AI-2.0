import { forwardRef, useState, type ReactNode } from 'react';

import { Button } from '../actions/button';
import { Input, type InputProps } from './input';

export interface PasswordInputProps extends Omit<
  InputProps,
  'type' | 'trailingAdornment'
> {
  showPasswordIcon?: ReactNode;
  hidePasswordIcon?: ReactNode;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

const defaultShowPasswordIcon = (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const defaultHidePasswordIcon = (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m3 3 18 18" />
    <path d="M10.58 10.58a2 2 0 0 0 2.83 2.83" />
    <path d="M9.88 5.09A10.94 10.94 0 0 1 12 4.9c6.5 0 10 7.1 10 7.1a16.4 16.4 0 0 1-3.2 4.15" />
    <path d="M6.61 6.61C3.58 8.64 2 12 2 12s3.5 7.1 10 7.1a10.9 10.9 0 0 0 5.39-1.4" />
  </svg>
);

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      showPasswordIcon = defaultShowPasswordIcon,
      hidePasswordIcon = defaultHidePasswordIcon,
      showPasswordLabel = 'Show password',
      hidePasswordLabel = 'Hide password',
      ...props
    },
    ref,
  ) {
    const [isVisible, setIsVisible] = useState(false);

    return (
      <Input
        {...props}
        ref={ref}
        type={isVisible ? 'text' : 'password'}
        trailingAdornment={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isVisible ? hidePasswordLabel : showPasswordLabel}
            aria-pressed={isVisible}
            onClick={() => setIsVisible((previous) => !previous)}
            className="-mr-1 h-auto w-auto p-1 text-text-subtle hover:text-text-secondary"
          >
            {isVisible ? hidePasswordIcon : showPasswordIcon}
          </Button>
        }
      />
    );
  },
);
