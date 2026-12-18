import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './services/password.service.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  providers: [AuthResolver, AuthService, PasswordService],
})
export class AuthModule {}
