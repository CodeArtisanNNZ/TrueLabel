import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { OcrRateLimitService } from '../services/ocr-rate-limit.service';
import { LabelOcrProcessingInterceptor } from './label-ocr-processing.interceptor';

describe('F24 processing interceptor cleanup', () => {
  const release = jest.fn();
  const limiter = { acquire: jest.fn(() => release) };
  const interceptor = new LabelOcrProcessingInterceptor(limiter as unknown as OcrRateLimitService);
  beforeEach(() => jest.clearAllMocks());

  function context(buffer: Buffer) {
    const request = { session: { user: { id: 2 } }, file: { buffer } };
    return {
      getHandler: () => ({ name: 'extract' }),
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }
  it('releases rate lease and erases uploaded buffer after success', async () => {
    const buffer = Buffer.from('food label');
    await expect(lastValueFrom(interceptor.intercept(context(buffer), { handle: () => of('ok') } as CallHandler))).resolves.toBe('ok');
    expect(buffer).toEqual(Buffer.alloc(buffer.length));
    expect(limiter.acquire).toHaveBeenCalledWith(2, 'extract');
    expect(release).toHaveBeenCalledTimes(1);
  });
  it('still releases the lease if multipart middleware has already removed the buffer', async () => {
    const incomplete = {
      getHandler: () => ({ name: 'extract' }),
      switchToHttp: () => ({ getRequest: () => ({ session: { user: { id: 2 } }, file: {} }) }),
    } as unknown as ExecutionContext;
    await expect(lastValueFrom(interceptor.intercept(incomplete, { handle: () => throwError(() => new Error('multipart rejection')) } as CallHandler))).rejects.toThrow('multipart rejection');
    expect(release).toHaveBeenCalledTimes(1);
  });
  it('releases lease and erases buffer on failure', async () => {
    const buffer = Buffer.from('food label');
    await expect(lastValueFrom(interceptor.intercept(context(buffer), { handle: () => throwError(() => new Error('failure')) } as CallHandler))).rejects.toThrow('failure');
    expect(buffer).toEqual(Buffer.alloc(buffer.length));
    expect(release).toHaveBeenCalledTimes(1);
  });
});
