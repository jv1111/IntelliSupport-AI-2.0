'use client';

import type { ReactNode, SubmitEventHandler } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';

import { Button, ErrorMessage, Input, PasswordInput } from '@intellisupport/ui';

interface SignInFormProps {
  username: string;
  password: string;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignInSubmit: SubmitEventHandler<HTMLFormElement>;
  forgotPasswordLink?: ReactNode;
  errorMessage?: string;
}

export function SignInForm({
  username,
  password,
  onUsernameChange,
  onPasswordChange,
  onSignInSubmit,
  forgotPasswordLink,
  errorMessage,
}: SignInFormProps) {
  return (
    <form onSubmit={onSignInSubmit} className="flex flex-col gap-5">
      <Input
        id="auth-username"
        name="username"
        label="Username"
        type="text"
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        placeholder="Enter your username"
        autoComplete="username"
        required
        leadingIcon={<User size={16} className="text-text-subtle" />}
      />

      <PasswordInput
        id="auth-password"
        name="password"
        label="Password"
        labelAction={forgotPasswordLink}
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        leadingIcon={<Lock size={16} className="text-text-subtle" />}
        showPasswordIcon={<Eye size={16} aria-hidden="true" />}
        hidePasswordIcon={<EyeOff size={16} aria-hidden="true" />}
      />

      <ErrorMessage message={errorMessage} variant="banner" />

      <Button type="submit" variant="primary" fullWidth className="mt-2">
        Sign In
      </Button>
    </form>
  );
}
