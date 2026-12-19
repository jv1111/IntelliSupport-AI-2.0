'use client';

import { forwardRef, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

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

const defaultShowPasswordIcon = <Eye size={16} aria-hidden="true" />;

const defaultHidePasswordIcon = <EyeOff size={16} aria-hidden="true" />;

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
