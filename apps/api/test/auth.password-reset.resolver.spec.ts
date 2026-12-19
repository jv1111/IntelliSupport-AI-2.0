import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthResolver } from '../src/modules/auth/auth.resolver.js';
import type { AuthService } from '../src/modules/auth/auth.service.js';
import type { SessionsService } from '../src/modules/sessions/sessions.service.js';

describe('AuthResolver password recovery', () => {
  const authService = {
    requestPasswordReset: vi.fn(),
    verifyPasswordResetCode: vi.fn(),
    resetPassword: vi.fn(),
  };

  const resolver = new AuthResolver(
    authService as unknown as AuthService,
    {} as SessionsService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should request a password reset code', async () => {
    const input = {
      email: 'owner@example.com',
    };

    const response = {
      challengeId: 'a'.repeat(64),
      message: 'A verification code will be sent.',
      resendSeconds: 60,
    };

    authService.requestPasswordReset.mockResolvedValue(response);

    await expect(resolver.requestPasswordReset(input)).resolves.toEqual(
      response,
    );

    expect(authService.requestPasswordReset).toHaveBeenCalledWith(input.email);
  });

  it('should verify a password reset code', async () => {
    const input = {
      challengeId: 'a'.repeat(64),
      code: '123456',
    };

    const response = {
      token: 'reset-token',
      expiresAt: new Date(),
    };

    authService.verifyPasswordResetCode.mockResolvedValue(response);

    await expect(resolver.verifyPasswordResetCode(input)).resolves.toEqual(
      response,
    );

    expect(authService.verifyPasswordResetCode).toHaveBeenCalledWith(
      input.challengeId,
      input.code,
    );
  });

  it('should reset the password and return the operation result', async () => {
    const input = {
      token: 'reset-token',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    };

    authService.resetPassword.mockResolvedValue({ success: true });

    await expect(resolver.resetPassword(input)).resolves.toBe(true);

    expect(authService.resetPassword).toHaveBeenCalledWith(input);
  });
});
