import {
  BadRequestException,
  Controller,
  Delete,
  HttpStatus,
  Param,
  ParseFilePipeBuilder,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { SessionsService } from '../sessions/sessions.service.js';
import { getBusinessUser } from '../auth/business-session.js';
import { ProductImageStorageService } from './product-image-storage.service.js';
import { ProductsService } from './products.service.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface UploadedProductImage {
  buffer: Buffer;
  mimetype: string;
}

@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly sessionsService: SessionsService,
    private readonly imageStorage: ProductImageStorageService,
  ) {}

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_SIZE },
    }),
  )
  async uploadImage(
    @Param('id') id: string,
    @Req() request: Request,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({
          fileType: /^image\/(jpeg|png|webp)$/,
        })
        .addMaxSizeValidator({
          maxSize: MAX_IMAGE_SIZE,
        })
        .build({
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        }),
    )
    file: UploadedProductImage,
  ) {
    const user = await getBusinessUser(request, this.sessionsService);
    const product = await this.productsService.findOne(user.id, id);

    if (product.isSample) {
      throw new BadRequestException('Sample products cannot be modified');
    }

    const imagePath = await this.imageStorage.upload(
      id,
      file.buffer,
      file.mimetype,
    );

    let imageUrl: string;

    try {
      imageUrl = await this.imageStorage.getSignedUrl(imagePath);
      await this.productsService.updateImagePath(user.id, id, imagePath);
    } catch (error) {
      await this.imageStorage.delete(imagePath).catch(() => undefined);
      throw error;
    }

    if (product.imagePath) {
      await this.imageStorage.delete(product.imagePath).catch(() => undefined);
    }

    return { imageUrl };
  }

  @Delete(':id/image')
  async removeImage(@Param('id') id: string, @Req() request: Request) {
    const user = await getBusinessUser(request, this.sessionsService);
    const product = await this.productsService.findOne(user.id, id);

    if (product.isSample) {
      throw new BadRequestException('Sample products cannot be modified');
    }

    if (product.imagePath) {
      await this.productsService.updateImagePath(user.id, id, null);
      await this.imageStorage.delete(product.imagePath).catch(() => undefined);
    }

    return { success: true };
  }
}
