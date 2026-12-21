import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './auth.service.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { SecurityModule } from '../security/security.module.js';
import { StoreModule } from '../store/store.module.js';
import { MailModule } from '../mail/mail.module.js';
import { GoogleAuthService } from './google-auth.service.js';
import { PasswordRecoveryService } from './password-recovery.service.js';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    StoreModule,
    MailModule,
    SecurityModule,
  ],
  providers: [
    AuthResolver,
    AuthService,
    GoogleAuthService,
    PasswordRecoveryService,
  ],
})
export class AuthModule {}
