// F24: authenticated, bounded HTTP client for the private Python OCR service.
import { Inject, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { OCR_CONFIG, OCR_MAX_RESPONSE_BYTES, OcrConfig } from '../models/ocr-config';
import { OcrResponseDto } from '../models/dto/ocr-response.dto';
import { ValidatedLabelImage } from '../models/label-ocr.types';

export type OcrClientFailure = 'invalid-image' | 'unavailable' | 'timeout' | 'busy' | 'invalid-response';

export class OcrClientError extends Error {
  constructor(readonly reason: OcrClientFailure) {
    super(reason);
    this.name = 'OcrClientError';
  }
}

@Injectable()
export class OcrClientService {
  constructor(@Inject(OCR_CONFIG) private readonly config: OcrConfig) {}

  // F24: clients cannot supply or override destination URL, token, or timeout.
  async extract(image: ValidatedLabelImage): Promise<OcrResponseDto> {
    if (!this.config.enabled || !this.config.endpoint) throw new OcrClientError('unavailable');
    const signal = AbortSignal.timeout(this.config.timeoutMs);
    const form = new FormData();
    const extension = image.mimeType === 'image/png' ? 'png' : 'jpg';
    form.append('image', new Blob([new Uint8Array(image.bytes)], { type: image.mimeType }), 'label.' + extension);
    try {
      const response = await fetch(this.config.endpoint, {
        method: 'POST', body: form, signal, redirect: 'error',
        headers: { Authorization: 'Bearer ' + this.config.serviceToken, Accept: 'application/json' },
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new OcrClientError(this.mapStatus(response.status));
      }
      return this.validateResponse(await this.readBoundedJson(response));
    } catch (error) {
      if (error instanceof OcrClientError) throw error;
      throw new OcrClientError(signal.aborted ? 'timeout' : 'unavailable');
    }
  }

  private mapStatus(status: number): OcrClientFailure {
    if ([400, 413, 415, 422].includes(status)) return 'invalid-image';
    if (status === 429) return 'busy';
    if (status === 504 || status === 408) return 'timeout';
    return 'unavailable';
  }

  private async readBoundedJson(response: Response): Promise<unknown> {
    if (!response.headers.get('content-type')?.includes('application/json') || !response.body) {
      await response.body?.cancel().catch(() => undefined);
      throw new OcrClientError('invalid-response');
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > OCR_MAX_RESPONSE_BYTES) throw new OcrClientError('invalid-response');
        chunks.push(value);
      }
    } finally {
      // Cleanup cancellation may reject if the stream already timed out; the
      // original HTTP/timeout error remains the reported failure.
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new OcrClientError('invalid-response');
    }
  }

  // F24: validate exact types and finite confidence range, without coercing external data.
  private validateResponse(raw: unknown): OcrResponseDto {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new OcrClientError('invalid-response');
    const dto = plainToInstance(OcrResponseDto, raw);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true, forbidUnknownValues: true });
    if (errors.length) throw new OcrClientError('invalid-response');
    return dto;
  }
}
