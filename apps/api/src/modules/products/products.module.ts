import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { ProductImageStorageService } from './product-image-storage.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsResolver } from './products.resolver.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  controllers: [ProductsController],
  providers: [ProductsResolver, ProductsService, ProductImageStorageService],
  exports: [ProductsService],
})
export class ProductsModule {}
