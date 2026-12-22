import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './auth.service.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { SecurityModule } from '../security/security.module.js';
import { StoreModule } from '../store/store.module.js';
import { MailModule } from '../mail/mail.module.js';
import { GoogleAuthModule } from './google-auth.module.js';
import { PasswordRecoveryService } from './password-recovery.service.js';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    StoreModule,
    MailModule,
    SecurityModule,
    GoogleAuthModule,
  ],
  providers: [AuthResolver, AuthService, PasswordRecoveryService],
})
export class AuthModule {}
