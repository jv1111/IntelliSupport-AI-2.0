import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { SecurityModule } from '../security/security.module.js';
import { GoogleAuthModule } from '../auth/google-auth.module.js';
import { ClientAuthResolver } from './client-auth.resolver.js';
import { ClientAuthService } from './client-auth.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, SecurityModule, GoogleAuthModule],
  providers: [ClientAuthResolver, ClientAuthService],
})
export class ClientAuthModule {}
