// F24: convert the OCR engine's estimated confidence to a review state.
import { Inject, Injectable } from '@nestjs/common';
import { OCR_CONFIG, OcrConfig } from '../models/ocr-config';
import { OcrResponseDto } from '../models/dto/ocr-response.dto';
import { OcrReview } from '../models/label-ocr.types';

@Injectable()
export class OcrConfidencePolicyService {
  constructor(@Inject(OCR_CONFIG) private readonly config: OcrConfig) {}

  // F24: even high-confidence text must be human-confirmed.
  evaluate(result: OcrResponseDto): OcrReview {
    if (!result.text.trim()) return this.manual('No readable text was found. Retry or enter the label manually.');
    const status = result.confidence >= this.config.confidenceThreshold ? 'ready' : 'low-confidence';
    return {
      status,
      text: result.text,
      confidence: result.confidence,
      message: status === 'ready'
        ? 'Compare the extracted text against the package before confirming.'
        : 'Some text may be incorrect or missing. Review and correct it, or enter the label manually.',
    };
  }

  manual(message: string): OcrReview {
    return { status: 'manual', text: '', confidence: null, message };
  }
}
