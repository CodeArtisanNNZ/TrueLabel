// F24: validate the actual image container and dimensions before forwarding bytes.
import { BadRequestException, Inject, Injectable, UnsupportedMediaTypeException, PayloadTooLargeException } from '@nestjs/common';
import { OCR_CONFIG, OcrConfig } from '../models/ocr-config';
import { LabelImageUpload, ValidatedLabelImage } from '../models/label-ocr.types';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_END = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const JPEG_SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

@Injectable()
export class LabelImageValidationService {
  constructor(@Inject(OCR_CONFIG) private readonly config: OcrConfig) {}

  // F24: reject missing, oversized, mismatched or malformed JPEG/PNG files.
  validate(file?: LabelImageUpload): ValidatedLabelImage {
    if (!Buffer.isBuffer(file?.buffer) || !file.buffer.length) {
      throw new BadRequestException('Choose a non-empty food-label image.');
    }
    const bytes = file.buffer;
    if (bytes.length > this.config.maxFileBytes) {
      throw new PayloadTooLargeException('The image is larger than the allowed upload size.');
    }
    const mimeType = this.detectType(bytes);
    if (!mimeType || mimeType !== file.mimetype) {
      throw new UnsupportedMediaTypeException('Only valid JPEG or PNG images are supported.');
    }
    const dimensions = mimeType === 'image/png' ? this.pngDimensions(bytes) : this.jpegDimensions(bytes);
    if (!dimensions || dimensions.width === 0 || dimensions.height === 0) {
      throw new BadRequestException('The image is damaged or incomplete.');
    }
    if (dimensions.width > Math.floor(this.config.maxPixels / dimensions.height)) {
      throw new PayloadTooLargeException('The image has too many pixels. Choose a smaller photo.');
    }
    return { bytes, mimeType };
  }

  private detectType(bytes: Buffer): ValidatedLabelImage['mimeType'] | null {
    if (bytes.subarray(0, 8).equals(PNG_SIGNATURE)) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    return null;
  }

  private pngDimensions(bytes: Buffer): { width: number; height: number } | null {
    if (bytes.length < 45 || bytes.readUInt32BE(8) !== 13 ||
        bytes.toString('ascii', 12, 16) !== 'IHDR' ||
        !bytes.subarray(-12).equals(PNG_END)) return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }

  private jpegDimensions(bytes: Buffer): { width: number; height: number } | null {
    if (bytes.length < 12 || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) return null;
    // JPEG marker segments carry a length; SOF contains 16-bit height and width.
    let position = 2;
    while (position + 4 <= bytes.length) {
      if (bytes[position++] !== 0xff) return null;
      while (position < bytes.length && bytes[position] === 0xff) position++;
      const marker = bytes[position++];
      if (marker === 0xda || marker === 0xd9 || position + 2 > bytes.length) return null;
      const length = bytes.readUInt16BE(position);
      if (length < 2 || position + length > bytes.length) return null;
      if (JPEG_SOF_MARKERS.has(marker)) {
        if (length < 8) return null;
        return { height: bytes.readUInt16BE(position + 3), width: bytes.readUInt16BE(position + 5) };
      }
      position += length;
    }
    return null;
  }
}
