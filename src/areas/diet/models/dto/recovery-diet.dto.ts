// Feature N3: DTO Contracts for Recovery Diet Plan
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { RecoveryConditionType } from '../diet-template.entity';

export type RecoveryTriggerInputType =
  | 'nutrient_overload'
  | 'allergen_reaction'
  | 'recall_contamination'
  | 'expired_or_flagged_batch';

const toOptionalInt = ({ value }: { value: any }) => {
  if (value === '' || value === null || value === undefined) return undefined;
  const parsed = parseInt(String(value), 10);
  return Number.isNaN(parsed) ? value : parsed;
};

export class EvaluateRecoveryDto {
  @IsIn([
    'nutrient_overload',
    'allergen_reaction',
    'recall_contamination',
    'expired_or_flagged_batch',
  ])
  triggerType: RecoveryTriggerInputType;

  @IsOptional()
  @IsIn([
    '',
    'sodium_overload',
    'sugar_overload',
    'saturated_fat_overload',
    'calorie_overload',
    'general_reset',
  ])
  nutrientCondition?: '' | RecoveryConditionType;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  @Max(3)
  durationDays?: number;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  templateId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  alertRef?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  triggerSummary?: string;
}

export class QueryRecoveryPlansDto {
  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}
