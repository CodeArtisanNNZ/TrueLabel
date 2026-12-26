// F24: apply limits before reading multipart data and wipe original buffers afterwards.
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { Observable, defer, finalize } from 'rxjs';
import { LabelImageUpload } from '../models/label-ocr.types';
import { OcrRateLimitService } from '../services/ocr-rate-limit.service';

@Injectable()
export class LabelOcrProcessingInterceptor implements NestInterceptor {
  constructor(private readonly limits: OcrRateLimitService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request & { file?: LabelImageUpload }>();
    const operation = context.getHandler().name === 'extract' ? 'extract' : 'confirm';
    const release = this.limits.acquire(request.session.user!.id, operation);
    return defer(() => next.handle()).pipe(finalize(() => {
      // Multer may clear the buffer while rejecting additional or malformed files.
      if (Buffer.isBuffer(request.file?.buffer)) request.file.buffer.fill(0);
      release();
    }));
  }
}
