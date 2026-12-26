// F24: session-bound review challenge; never stores label text or images.
import { ForbiddenException, Injectable } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'crypto';
import { OCR_REVIEW_TTL_MS } from '../models/ocr-config';
import { ConfirmLabelTextDto } from '../models/dto/confirm-label-text.dto';
import { ReviewChallenge } from '../models/label-ocr.types';

@Injectable()
export class LabelReviewConfirmationService {
  // F24: retries and manual input keep the same short-lived review challenge.
  begin(userId: number, current?: ReviewChallenge, now = Date.now()): ReviewChallenge {
    if (current?.userId === userId && current.expiresAt > now) return current;
    return { token: randomBytes(32).toString('hex'), userId, expiresAt: now + OCR_REVIEW_TTL_MS };
  }

  // F24: only reviewed text from the authenticated session enters analysis.
  verify(userId: number, challenge: ReviewChallenge | undefined, dto: ConfirmLabelTextDto, now = Date.now()): void {
    if (!challenge || challenge.userId !== userId || challenge.expiresAt <= now ||
        dto.confirmed !== 'yes' || !/^[a-f0-9]{64}$/.test(dto.reviewToken) ||
        !timingSafeEqual(Buffer.from(challenge.token, 'hex'), Buffer.from(dto.reviewToken, 'hex'))) {
      throw new ForbiddenException('The review is not confirmed or has expired. Open Food-label OCR again.');
    }
  }
}
