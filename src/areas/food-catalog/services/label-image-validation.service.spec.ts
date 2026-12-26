import { BadRequestException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { readOcrConfig } from '../models/ocr-config';
import { LabelImageValidationService } from './label-image-validation.service';

describe('F24 image validation', () => {
  // Real valid 1px PNG (base64), independent of the larger Python OCR fixture.
  const fixture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=', 'base64');
  const config = readOcrConfig({});
  const validator = new LabelImageValidationService(config);
  it('accepts genuine PNG content', () => {
    expect(validator.validate({ buffer: Buffer.from(fixture), mimetype: 'image/png' }).mimeType).toBe('image/png');
  });
  it('rejects absent or empty files', () => {
    expect(() => validator.validate()).toThrow(BadRequestException);
    expect(() => validator.validate({ buffer: Buffer.alloc(0), mimetype: 'image/png' })).toThrow(BadRequestException);
  });
  it('rejects fake or mismatched MIME signatures', () => {
    expect(() => validator.validate({ buffer: Buffer.from('arbitrary content'), mimetype: 'image/png' })).toThrow(UnsupportedMediaTypeException);
    expect(() => validator.validate({ buffer: fixture, mimetype: 'image/jpeg' })).toThrow(UnsupportedMediaTypeException);
  });
  it('rejects corrupted/truncated containers', () => {
    expect(() => validator.validate({ buffer: fixture.subarray(0, 40), mimetype: 'image/png' })).toThrow(BadRequestException);
    expect(() => validator.validate({ buffer: Buffer.from([255, 216, 255, 217]), mimetype: 'image/jpeg' })).toThrow(BadRequestException);
  });
  it('rejects excessive size and pixel area', () => {
    expect(() => new LabelImageValidationService({ ...config, maxFileBytes: 10 }).validate({ buffer: fixture, mimetype: 'image/png' })).toThrow(PayloadTooLargeException);
    const excessive = Buffer.from(fixture);
    excessive.writeUInt32BE(100000, 16);
    excessive.writeUInt32BE(100000, 20);
    expect(() => validator.validate({ buffer: excessive, mimetype: 'image/png' })).toThrow(PayloadTooLargeException);
  });
  it('reads JPEG SOF dimensions and rejects malformed segment lengths', () => {
    // Synthetic bounded header; Python performs compressed-image decode.
    const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 8, 8, 0, 20, 0, 40, 1, 0xff, 0xd9]);
    expect(validator.validate({ buffer: jpegHeader, mimetype: 'image/jpeg' }).mimeType).toBe('image/jpeg');
    jpegHeader[5] = 255;
    expect(() => validator.validate({ buffer: jpegHeader, mimetype: 'image/jpeg' })).toThrow(BadRequestException);
  });
});
