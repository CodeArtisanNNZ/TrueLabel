import { readOcrConfig } from '../models/ocr-config';
import { OcrClientService } from './ocr-client.service';

describe('F24 OCR client', () => {
  const config = readOcrConfig({ OCR_ENABLED: 'true', OCR_SERVICE_URL: 'http://ocr:8000', OCR_SERVICE_TOKEN: 'test-token' });
  const image = { bytes: Buffer.from('synthetic image test'), mimeType: 'image/png' as const };
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  beforeEach(() => { fetchMock = jest.spyOn(global, 'fetch'); });
  afterEach(() => fetchMock.mockRestore());
  const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });

  it('posts multipart to the configured private endpoint with bearer authentication', async () => {
    fetchMock.mockResolvedValue(json({ text: 'Milk', confidence: 86.4 }));
    await expect(new OcrClientService(config).extract(image)).resolves.toMatchObject({ text: 'Milk', confidence: 86.4 });
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://ocr:8000/ocr');
    expect(options).toMatchObject({ method: 'POST', redirect: 'error', headers: { Authorization: 'Bearer test-token' } });
    expect((options!.body as FormData).get('image')).toBeInstanceOf(Blob);
  });
  it.each([{text:'x', confidence:'90'}, {text:'x', confidence:101}, {text:'x', confidence:-1}, {text:null, confidence:20}, {text:'x', confidence:10, extra:true}, [], {text:'a'.repeat(12001), confidence:20}])('rejects malformed response %p', async value => {
    fetchMock.mockResolvedValue(json(value));
    await expect(new OcrClientService(config).extract(image)).rejects.toMatchObject({ reason: 'invalid-response' });
  });
  it.each([[400, 'invalid-image'], [415, 'invalid-image'], [422, 'unavailable'], [429, 'busy'], [503, 'unavailable'], [504, 'timeout']])('maps HTTP status %s', async (status, reason) => {
    fetchMock.mockResolvedValue(new Response('error', { status: Number(status) }));
    await expect(new OcrClientService(config).extract(image)).rejects.toMatchObject({ reason });
  });
  it('rejects network failure and disabled config', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    await expect(new OcrClientService(config).extract(image)).rejects.toMatchObject({ reason: 'unavailable' });
    await expect(new OcrClientService({ ...config, enabled: false }).extract(image)).rejects.toMatchObject({ reason: 'unavailable' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('rejects excessive or invalid JSON and wrong content types', async () => {
    for (const response of [json({ text: 'x'.repeat(66000), confidence: 10 }), new Response('not-json', { headers: { 'content-type': 'application/json' } }), new Response('html')]) {
      fetchMock.mockResolvedValueOnce(response);
      await expect(new OcrClientService(config).extract(image)).rejects.toMatchObject({ reason: 'invalid-response' });
    }
  });
  it('classifies a real AbortSignal timeout', async () => {
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options!.signal!.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }));
    const keepAlive = setInterval(() => undefined, 20);
    try {
      await expect(new OcrClientService({ ...config, timeoutMs: 10 }).extract(image)).rejects.toMatchObject({ reason: 'timeout' });
    } finally {
      clearInterval(keepAlive);
    }
  });
});
