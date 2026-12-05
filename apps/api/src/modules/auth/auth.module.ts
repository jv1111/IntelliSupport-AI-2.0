import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './services/password.service.js';

@Module({
  imports: [PrismaModule],
  providers: [AuthResolver, AuthService, PasswordService],
})
export class AuthModule {}
