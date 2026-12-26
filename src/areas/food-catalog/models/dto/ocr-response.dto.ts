// F24: validates the private Python service's response before using it.
import { IsNumber, IsString, Max, MaxLength, Min } from 'class-validator';
import { OCR_MAX_TEXT_LENGTH } from '../ocr-config';

export class OcrResponseDto {
  @IsString()
  @MaxLength(OCR_MAX_TEXT_LENGTH)
  text: string;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100)
  confidence: number;
}
