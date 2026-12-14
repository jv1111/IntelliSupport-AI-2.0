import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { AppResolver } from './app.resolver.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { KnowledgeModule } from './modules/knowledge/knowledge.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { BotManagerModule } from './modules/bot-manager/bot-manager.module.js';
import { SamplesModule } from './modules/samples/samples.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
    }),
    AuthModule,
    KnowledgeModule,
    ProductsModule,
    BotManagerModule,
    SamplesModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}
