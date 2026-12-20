import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

export interface GoogleIdentity {
  subject: string;
  email: string;
}

@Injectable()
export class GoogleAuthService {
  async verifyAuthorizationCode(
    codeInput: string,
    origin: string,
  ): Promise<GoogleIdentity> {
    const code = typeof codeInput === 'string' ? codeInput.trim() : '';
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

    if (!clientId || !clientSecret) {
      throw new InternalServerErrorException(
        'Google authentication is not configured',
      );
    }

    if (!code || code.length > 4096) {
      throw new UnauthorizedException('Invalid Google authorization code');
    }

    if (!this.isAllowedOrigin(origin)) {
      throw new ForbiddenException(
        'Google authentication origin is not allowed',
      );
    }

    try {
      const client = new OAuth2Client(clientId, clientSecret, origin);
      const { tokens } = await client.getToken(code);

      if (!tokens.id_token) {
        throw new UnauthorizedException('Google identity verification failed');
      }

      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: clientId,
      });

      const payload = ticket.getPayload();

      if (!payload?.sub || !payload.email || payload.email_verified !== true) {
        throw new UnauthorizedException(
          'A verified Google email address is required',
        );
      }

      return {
        subject: payload.sub,
        email: payload.email.trim().toLowerCase(),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException(
        'Google authorization could not be verified',
      );
    }
  }

  private isAllowedOrigin(origin: string): boolean {
    if (!origin) {
      return false;
    }

    let normalizedOrigin: string;

    try {
      const parsed = new URL(origin);

      if (parsed.origin !== origin) {
        return false;
      }

      normalizedOrigin = parsed.origin;
    } catch {
      return false;
    }

    const allowedOrigins = (
      process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001'
    )
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    return allowedOrigins.includes(normalizedOrigin);
  }
}
