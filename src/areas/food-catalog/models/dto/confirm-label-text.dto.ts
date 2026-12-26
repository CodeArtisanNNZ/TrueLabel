// F24: validation at the explicit human confirmation boundary.
import { Equals, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { OCR_MAX_TEXT_LENGTH } from '../ocr-config';

export class ConfirmLabelTextDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  reviewToken: string;

  @Equals('yes', { message: 'Review the label, then explicitly confirm the corrected text.' })
  confirmed: 'yes';

  @IsString()
  @IsNotEmpty()
  @MaxLength(OCR_MAX_TEXT_LENGTH)
  @Matches(/\S/u, { message: 'Enter the label text before confirming.' })
  @Matches(/^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/u, {
    message: 'The label contains unsupported control characters.',
  })
  text: string;

  @IsOptional()
  @IsString()
  _csrf?: string;
}
