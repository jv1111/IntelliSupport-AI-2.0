import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { MailModule } from '../mail/mail.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { ClientEmailResolver } from './client-email.resolver.js';
import { ClientEmailService } from './client-email.service.js';

@Module({
  imports: [PrismaModule, MailModule, SessionsModule],
  providers: [ClientEmailResolver, ClientEmailService],
})
export class ClientEmailModule {}
