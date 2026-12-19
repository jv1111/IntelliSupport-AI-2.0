import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { MailModule } from '../mail/mail.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { BusinessEmailResolver } from './business-email.resolver.js';
import { BusinessEmailService } from './business-email.service.js';

@Module({
  imports: [PrismaModule, MailModule, SessionsModule],
  providers: [BusinessEmailResolver, BusinessEmailService],
})
export class BusinessEmailModule {}
