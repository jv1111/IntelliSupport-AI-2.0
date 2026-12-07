'use client';

import type { ReactNode, SubmitEventHandler } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';

import { Button } from '../actions/button';
import { Input } from '../forms/input';
import { PasswordInput } from '../forms/password-input';

export interface SignInFormProps {
  username: string;
  password: string;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignInSubmit: SubmitEventHandler<HTMLFormElement>;
  isSigningIn?: boolean;
  forgotPasswordLink?: ReactNode;
  errorMessage?: string;
}

export function SignInForm({
  username,
  password,
  onUsernameChange,
  onPasswordChange,
  onSignInSubmit,
  isSigningIn = false,
  forgotPasswordLink,
  errorMessage,
}: SignInFormProps) {
  return (
    <form onSubmit={onSignInSubmit} className="flex flex-col gap-5">
      <Input
        id="auth-username"
        label="Username"
        type="text"
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        placeholder="Enter your username"
        autoComplete="username"
        leadingIcon={<User size={16} className="text-text-subtle" />}
      />

      <PasswordInput
        id="auth-password"
        label="Password"
        labelAction={forgotPasswordLink}
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        leadingIcon={<Lock size={16} className="text-text-subtle" />}
        showPasswordIcon={<Eye size={16} aria-hidden="true" />}
        hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
      />

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-lg border border-feedback-danger/30 bg-feedback-danger/10 px-3 py-2 text-sm text-feedback-danger-strong"
        >
          {errorMessage}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        className="mt-2"
        disabled={isSigningIn}
      >
        <span>{isSigningIn ? 'Signing in...' : 'Sign In'}</span>
      </Button>
    </form>
  );
}
