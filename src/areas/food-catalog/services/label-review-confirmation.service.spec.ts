import { ForbiddenException } from '@nestjs/common';
import { LabelReviewConfirmationService } from './label-review-confirmation.service';

describe('F24 review challenge', () => {
  const service = new LabelReviewConfirmationService();
  const challenge = service.begin(1, undefined, 100);
  const dto = { reviewToken: challenge.token, confirmed: 'yes' as const, text: 'Ingredients: milk' };
  it('generates an unpredictable token and retains it during retries', () => {
    expect(challenge.token).toMatch(/^[a-f0-9]{64}$/);
    expect(service.begin(1, challenge, 101)).toBe(challenge);
    expect(service.begin(2, challenge, 101).token).not.toBe(challenge.token);
    expect(service.begin(1, challenge, challenge.expiresAt).token).not.toBe(challenge.token);
  });
  it('allows only an explicitly confirmed matching session challenge', () => {
    expect(() => service.verify(1, challenge, dto, 101)).not.toThrow();
    expect(() => service.verify(2, challenge, dto, 101)).toThrow(ForbiddenException);
    expect(() => service.verify(1, undefined, dto, 101)).toThrow(ForbiddenException);
    expect(() => service.verify(1, challenge, dto, challenge.expiresAt)).toThrow(ForbiddenException);
    expect(() => service.verify(1, challenge, { ...dto, reviewToken: 'e'.repeat(64) }, 101)).toThrow(ForbiddenException);
    expect(() => service.verify(1, challenge, { ...dto, confirmed: undefined }, 101)).toThrow(ForbiddenException);
  });
});
