import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { SamplesResolver } from './samples.resolver.js';
import { SamplesService } from './samples.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  providers: [SamplesResolver, SamplesService],
})
export class SamplesModule {}
