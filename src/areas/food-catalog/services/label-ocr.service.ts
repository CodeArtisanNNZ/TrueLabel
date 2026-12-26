// F24: orchestrates upload validation, OCR extraction, fallback and confirmed analysis.
import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { OCR_CONFIG, OcrConfig, BYTES_PER_MB } from '../models/ocr-config';
import { LabelImageUpload, OcrReview, ReviewChallenge } from '../models/label-ocr.types';
import { ConfirmLabelTextDto } from '../models/dto/confirm-label-text.dto';
import { LabelImageValidationService } from './label-image-validation.service';
import { OcrClientError, OcrClientService } from './ocr-client.service';
import { OcrConfidencePolicyService } from './ocr-confidence-policy.service';
import { LabelReviewConfirmationService } from './label-review-confirmation.service';
import { LabelAnalysisService } from './label-analysis.service';

@Injectable()
export class LabelOcrService {
  private readonly logger = new Logger(LabelOcrService.name);

  constructor(
    @Inject(OCR_CONFIG) private readonly config: OcrConfig,
    private readonly validator: LabelImageValidationService,
    private readonly client: OcrClientService,
    private readonly policy: OcrConfidencePolicyService,
    private readonly confirmation: LabelReviewConfirmationService,
    private readonly analysis: LabelAnalysisService,
  ) {}

  getUploadSettings() {
    return { ocrEnabled: this.config.enabled, maxFileMb: this.config.maxFileBytes / BYTES_PER_MB };
  }

  // F24: keep the manual workflow usable before and after service failures.
  async extract(file?: LabelImageUpload): Promise<OcrReview> {
    const image = this.validator.validate(file);
    if (!this.config.enabled) return this.policy.manual('Photo extraction is not enabled. Enter the label manually.');
    try {
      return this.policy.evaluate(await this.client.extract(image));
    } catch (error) {
      if (error instanceof OcrClientError && error.reason === 'invalid-image') {
        throw new BadRequestException('This image could not be decoded. Choose another JPEG or PNG.');
      }
      const reason = error instanceof OcrClientError ? error.reason : 'unavailable';
      this.logger.warn('F24 extraction failed: ' + reason + '; no image or label content logged.');
      const message = reason === 'timeout' ? 'Photo extraction timed out. Retry or enter the label manually.'
        : reason === 'busy' ? 'The OCR service is busy. Retry shortly or enter the label manually.'
        : 'Photo extraction is unavailable. Retry or enter the label manually.';
      return this.policy.manual(message);
    }
  }

  beginReview(userId: number, current?: ReviewChallenge) {
    return this.confirmation.begin(userId, current);
  }

  // F24: the only path to analysis requires both session challenge and explicit review.
  confirm(userId: number, challenge: ReviewChallenge | undefined, dto: ConfirmLabelTextDto) {
    this.confirmation.verify(userId, challenge, dto);
    return this.analysis.analyze(dto.text);
  }
}
