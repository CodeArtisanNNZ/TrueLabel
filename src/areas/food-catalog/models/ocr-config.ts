// F24: server-owned OCR settings and resource limits.
export const BYTES_PER_MB = 1024 * 1024;
export const OCR_HARD_MAX_BYTES = 10 * BYTES_PER_MB;
export const OCR_MAX_TEXT_LENGTH = 12_000;
export const OCR_MAX_RESPONSE_BYTES = 64 * 1024;
export const OCR_REVIEW_TTL_MS = 30 * 60 * 1000;

export interface OcrConfig {
  enabled: boolean;
  endpoint: URL | null;
  serviceToken: string;
  timeoutMs: number;
  confidenceThreshold: number;
  maxFileBytes: number;
  maxPixels: number;
}

function setting(value: string | undefined, fallback: number, min: number, max: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

function parseEndpoint(raw: string | undefined): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || url.pathname !== '/') return null;
    return new URL('/ocr', url.origin);
  } catch {
    return null; // Invalid server configuration: keep manual entry available.
  }
}

export function readOcrConfig(env: NodeJS.ProcessEnv = process.env): OcrConfig {
  const endpoint = parseEndpoint(env.OCR_SERVICE_URL);
  const serviceToken = env.OCR_SERVICE_TOKEN?.trim() || '';
  return {
    enabled: env.OCR_ENABLED === 'true' && endpoint !== null && serviceToken.length > 0,
    endpoint,
    serviceToken,
    timeoutMs: setting(env.OCR_TIMEOUT_MS, 15000, 1000, 30000),
    confidenceThreshold: setting(env.OCR_CONFIDENCE_THRESHOLD, 75, 0, 100),
    maxFileBytes: setting(env.OCR_MAX_FILE_SIZE_MB, 5, 1, 10) * BYTES_PER_MB,
    maxPixels: setting(env.OCR_MAX_PIXELS, 20_000_000, 1, 20_000_000),
  };
}
export const OCR_CONFIG = Symbol('OCR_CONFIG');
