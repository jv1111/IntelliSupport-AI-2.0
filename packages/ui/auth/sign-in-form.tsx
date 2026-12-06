'use client';

import type { ReactNode, SubmitEventHandler } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';

import { Button } from '../actions/button';
import { Input } from '../forms/input';
import { PasswordInput } from '../forms/password-input';

export interface SignInFormProps {
  username: string;
  password: string;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignInSubmit: SubmitEventHandler<HTMLFormElement>;
  forgotPasswordLink?: ReactNode;
}

export function SignInForm({
  username,
  password,
  onUsernameChange,
  onPasswordChange,
  onSignInSubmit,
  forgotPasswordLink,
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

      <Button
        type="submit"
        variant="primary"
        fullWidth
        className="mt-2"
        rightIcon={<ArrowRight size={16} aria-hidden="true" />}
      >
        <span>Sign In</span>
      </Button>
    </form>
  );
}
