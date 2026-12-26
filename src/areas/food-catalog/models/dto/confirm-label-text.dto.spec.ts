import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ConfirmLabelTextDto } from './confirm-label-text.dto';

describe('F24 ConfirmLabelTextDto', () => {
  const valid = { reviewToken: 'a'.repeat(64), confirmed: 'yes', text: 'Ingredients: milk' };
  const errors = (candidate: object) => validateSync(plainToInstance(ConfirmLabelTextDto, candidate), { whitelist: true, forbidNonWhitelisted: true });
  it('accepts only explicit confirmation with text and a review token', () => expect(errors(valid)).toHaveLength(0));
  it.each(['', '  ', '\0bad', 'a'.repeat(12001)])('rejects empty, control characters or excessive text', text => expect(errors({ ...valid, text })).not.toHaveLength(0));
  it.each([{}, { ...valid, confirmed: false }, { ...valid, reviewToken: 'forged' }, { ...valid, productId: 1 }])('rejects missing or malformed confirmation and record mutations', input => expect(errors(input)).not.toHaveLength(0));
});
