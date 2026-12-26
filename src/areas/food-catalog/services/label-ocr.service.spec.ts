import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { readOcrConfig } from '../models/ocr-config';
import { LabelImageValidationService } from './label-image-validation.service';
import { OcrClientError, OcrClientService } from './ocr-client.service';
import { OcrConfidencePolicyService } from './ocr-confidence-policy.service';
import { LabelReviewConfirmationService } from './label-review-confirmation.service';
import { LabelAnalysisService } from './label-analysis.service';
import { LabelOcrService } from './label-ocr.service';

describe('F24 orchestration', () => {
  const config = readOcrConfig({ OCR_ENABLED:'true', OCR_SERVICE_URL:'http://ocr:8000', OCR_SERVICE_TOKEN:'test' });
  const file = { buffer: Buffer.from('test'), mimetype: 'image/png' };
  const validator = { validate: jest.fn(() => ({ bytes: file.buffer, mimeType: 'image/png' as const })) };
  const client = { extract: jest.fn() };
  const analysis = { analyze: jest.fn() };
  const confirmation = new LabelReviewConfirmationService();
  const service = new LabelOcrService(config, validator as unknown as LabelImageValidationService, client as unknown as OcrClientService, new OcrConfidencePolicyService(config), confirmation, analysis as unknown as LabelAnalysisService);
  beforeEach(() => jest.clearAllMocks());
  it('never automatically analyzes extracted text', async () => {
    client.extract.mockResolvedValue({text:'Wrong', confidence:99});
    await expect(service.extract(file)).resolves.toMatchObject({ status:'ready',text:'Wrong' });
    expect(analysis.analyze).not.toHaveBeenCalled();
  });
  it('only sends corrected confirmed text to analysis', () => {
    const challenge = service.beginReview(1);
    const dto = { reviewToken: challenge.token, confirmed: 'yes' as const, text: 'Ingredients: Corrected' };
    expect(() => service.confirm(2, challenge, dto)).toThrow(ForbiddenException);
    expect(analysis.analyze).not.toHaveBeenCalled();
    service.confirm(1, challenge, dto);
    expect(analysis.analyze).toHaveBeenCalledWith(dto.text);
  });
  it.each(['timeout','busy','invalid-response','unavailable'] as const)('offers manual input after %s', async reason => {
    client.extract.mockRejectedValue(new OcrClientError(reason));
    await expect(service.extract(file)).resolves.toMatchObject({status:'manual',confidence:null,text:''});
  });
  it('rejects invalid image decode errors', async () => {
    client.extract.mockRejectedValue(new OcrClientError('invalid-image'));
    await expect(service.extract(file)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('does not call remote OCR when feature flag is disabled', async () => {
    const disabled = new LabelOcrService({ ...config, enabled:false }, validator as unknown as LabelImageValidationService, client as unknown as OcrClientService, new OcrConfidencePolicyService(config), confirmation, analysis as unknown as LabelAnalysisService);
    await expect(disabled.extract(file)).resolves.toMatchObject({status:'manual'});
    expect(client.extract).not.toHaveBeenCalled();
  });
});
