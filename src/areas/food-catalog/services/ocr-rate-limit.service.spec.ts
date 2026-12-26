import { OcrRateLimitService } from './ocr-rate-limit.service';

describe('F24 process-local rate limit', () => {
  it('caps concurrent OCR processing and releases once after completion', () => {
    const limiter = new OcrRateLimitService();
    const a = limiter.acquire(1, 'extract', 0);
    const b = limiter.acquire(2, 'extract', 0);
    expect(() => limiter.acquire(3, 'extract', 0)).toThrow();
    a(); a();
    const c = limiter.acquire(3, 'extract', 0);
    expect(() => limiter.acquire(4, 'extract', 0)).toThrow();
    b(); c();
  });
  it('limits account attempts independently of manual confirmation, then expires the window', () => {
    const limiter = new OcrRateLimitService();
    for (let i=0;i<6;i++) limiter.acquire(1, 'extract', 0)();
    expect(() => limiter.acquire(1, 'extract', 0)).toThrow();
    for (let i=0;i<12;i++) limiter.acquire(1, 'confirm', 0)();
    expect(() => limiter.acquire(1, 'confirm', 0)).toThrow();
    expect(() => limiter.acquire(1, 'extract', 60001)()).not.toThrow();
  });
});
