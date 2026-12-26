// F24: thin, authenticated MVC routes for label extraction and explicit confirmation.
import {
  Body, Controller, Get, Header, HttpCode, Post, Render, Req, UploadedFile,
  UseGuards, UseInterceptors, ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedGuard } from '../../../common/guards/authenticated.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { OCR_HARD_MAX_BYTES } from '../models/ocr-config';
import { LabelImageUpload } from '../models/label-ocr.types';
import { ConfirmLabelTextDto } from '../models/dto/confirm-label-text.dto';
import { LabelOcrProcessingInterceptor } from '../interceptors/label-ocr-processing.interceptor';
import { LabelOcrService } from '../services/label-ocr.service';

const confirmValidation = new ValidationPipe({
  transform: true, whitelist: true, forbidNonWhitelisted: true,
});

@Controller('catalog/label-ocr')
@UseGuards(AuthenticatedGuard, RolesGuard)
@Roles('consumer', 'manufacturer')
export class LabelOcrController {
  constructor(private readonly ocr: LabelOcrService) {}

  // F24: open manual or image workflow; only a random review challenge is saved in session.
  @Get()
  @Header('Cache-Control', 'private, no-store')
  @Render('areas/food-catalog/views/label-ocr-upload')
  open(@Req() req: Request) {
    const user = req.session.user!;
    const challenge = this.ocr.beginReview(user.id, req.session.labelOcrReview);
    req.session.labelOcrReview = challenge;
    return { user, title: 'Food-label OCR — TrueLabel', reviewToken: challenge.token, ...this.ocr.getUploadSettings() };
  }

  // F24: validate exactly one multipart file; no file is written to disk.
  @Post('extract')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  @UseInterceptors(LabelOcrProcessingInterceptor, FileInterceptor('image', {
    limits: { fileSize: OCR_HARD_MAX_BYTES, files: 1, fields: 0, parts: 2 },
  }))
  async extract(@UploadedFile() file: LabelImageUpload | undefined, @Req() req: Request) {
    const result = await this.ocr.extract(file);
    const challenge = this.ocr.beginReview(req.session.user!.id, req.session.labelOcrReview);
    req.session.labelOcrReview = challenge;
    return { ...result, reviewToken: challenge.token };
  }

  // F24: reject unconfirmed text and render read-only results.
  @Post('confirm')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  @UseInterceptors(LabelOcrProcessingInterceptor)
  @Render('areas/food-catalog/views/label-ocr-results')
  async confirm(@Body(confirmValidation) dto: ConfirmLabelTextDto, @Req() req: Request) {
    const user = req.session.user!;
    const analysis = await this.ocr.confirm(user.id, req.session.labelOcrReview, dto);
    return { user, title: 'Confirmed label analysis — TrueLabel', analysis };
  }
}
