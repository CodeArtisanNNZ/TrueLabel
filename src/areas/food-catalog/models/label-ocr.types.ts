// F24: shared typed, read-only data contracts; no new persistence entities.
import { OcrResponseDto } from './dto/ocr-response.dto';

export interface LabelImageUpload {
  buffer: Buffer;
  mimetype: string;
}

export interface ValidatedLabelImage {
  bytes: Buffer;
  mimeType: 'image/jpeg' | 'image/png';
}

export type OcrReviewStatus = 'ready' | 'low-confidence' | 'manual';
export interface OcrReview {
  status: OcrReviewStatus;
  text: string;
  confidence: OcrResponseDto['confidence'] | null;
  message: string;
}

export interface ReviewChallenge {
  token: string;
  userId: number;
  expiresAt: number;
}

export type NutritionBasis = 'per 100 g' | 'per 100 ml' | 'per serving' | 'unknown';
export interface LabelNutritionValue {
  name: string;
  value: number;
  unit: string;
}

export interface NormalizedLabel {
  ingredients: string[];
  nutrition: {
    basis: NutritionBasis;
    values: LabelNutritionValue[];
    unparsed: string[];
  };
  notes: string[];
}

export interface LabelAnalysis extends NormalizedLabel {
  warnings: {
    ingredient: string;
    ruleType: string;
    severity: string;
    name: string;
    explanation: string;
    source: string;
  }[];
}
