import { readOcrConfig } from '../models/ocr-config';
import { OcrConfidencePolicyService } from './ocr-confidence-policy.service';

describe('F24 confidence policy', () => {
  const policy = new OcrConfidencePolicyService(readOcrConfig({}));
  it.each([75, 100])('keeps readable high confidence text in review, %s', confidence =>
    expect(policy.evaluate({ text: 'milk', confidence })).toMatchObject({ status: 'ready', confidence, text: 'milk' }));
  it.each([0, 74.9])('preserves low confidence text for manual correction, %s', confidence =>
    expect(policy.evaluate({ text: 'milk', confidence })).toMatchObject({ status: 'low-confidence', confidence, text: 'milk' }));
  it('offers manual entry for empty results and failures', () =>
    expect(policy.evaluate({ text: '  ', confidence: 0 })).toMatchObject({ status: 'manual', text: '', confidence: null }));
});
