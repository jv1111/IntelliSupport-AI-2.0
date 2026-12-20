import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type {
  OnboardingSessionUser,
  SessionUser,
  SessionsService,
} from '../sessions/sessions.service.js';
import { getSessionToken } from './session-cookie.js';

export async function getBusinessUser(
  request: Request,
  sessionsService: SessionsService,
): Promise<SessionUser> {
  const sessionToken = getSessionToken(request);

  if (!sessionToken) {
    throw new UnauthorizedException('Authentication required');
  }

  const user = await sessionsService.validate(sessionToken);

  if (!user) {
    throw new UnauthorizedException('Authentication required');
  }

  return user;
}

export async function getOnboardingBusinessUser(
  request: Request,
  sessionsService: SessionsService,
): Promise<OnboardingSessionUser> {
  const sessionToken = getSessionToken(request);

  if (!sessionToken) {
    throw new UnauthorizedException('Onboarding authentication required');
  }

  const user = await sessionsService.validateOnboarding(sessionToken);

  if (!user) {
    throw new UnauthorizedException('Onboarding authentication required');
  }

  return user;
}
