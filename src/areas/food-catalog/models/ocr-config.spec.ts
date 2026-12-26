import { BYTES_PER_MB, readOcrConfig } from './ocr-config';

describe('F24 OCR configuration', () => {
  it('keeps photo extraction disabled unless all settings are valid', () => {
    expect(readOcrConfig({}).enabled).toBe(false);
    expect(readOcrConfig({ OCR_ENABLED: 'true' }).enabled).toBe(false);
    expect(readOcrConfig({ OCR_ENABLED: 'true', OCR_SERVICE_URL: 'https://internal.example', OCR_SERVICE_TOKEN: 'test-token' }).enabled).toBe(true);
  });
  it.each(['ftp://wrong.example', 'https://a:b@host', 'https://host/?x=1', 'https://host/other'])('rejects unsupported destinations %s', url => {
    expect(readOcrConfig({ OCR_ENABLED: 'true', OCR_SERVICE_URL: url, OCR_SERVICE_TOKEN: 'test-token' }).enabled).toBe(false);
  });
  it('bounds numeric settings and derives only the known OCR route', () => {
    const config = readOcrConfig({ OCR_SERVICE_URL: 'http://ocr:8000', OCR_MAX_FILE_SIZE_MB: '3', OCR_MAX_PIXELS: '99999999', OCR_TIMEOUT_MS: '-1', OCR_CONFIDENCE_THRESHOLD: '101' });
    expect(config.endpoint?.href).toBe('http://ocr:8000/ocr');
    expect(config.maxFileBytes).toBe(3 * BYTES_PER_MB);
    expect(config.maxPixels).toBe(20_000_000);
    expect(config.timeoutMs).toBe(15000);
    expect(config.confidenceThreshold).toBe(75);
  });
});
