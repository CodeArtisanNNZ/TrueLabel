// Feature N3 & N4: Admin/Inspector Diet Template DTOs
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  DietGoalType,
  DietTemplateType,
  RecoveryConditionType,
} from '../../../diet/models/diet-template.entity';

const toOptionalInt = ({ value }: { value: any }) => {
  if (value === '' || value === null || value === undefined) return undefined;
  const n = parseInt(String(value), 10);
  return Number.isNaN(n) ? value : n;
};

const toInt = ({ value }: { value: any }) => {
  const n = parseInt(String(value), 10);
  return Number.isNaN(n) ? value : n;
};

export class QueryDietTemplatesDto {
  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @IsIn(['all', 'overall_weekly', 'recovery'])
  templateType?: 'all' | DietTemplateType;

  @IsOptional()
  @IsIn(['all', 'approved', 'pending'])
  reviewStatus?: 'all' | 'approved' | 'pending';

  @IsOptional()
  @IsString()
  q?: string;
}

export class CreateDietTemplateDto {
  @IsString()
  @Length(3, 80)
  templateKey: string;

  @IsIn(['overall_weekly', 'recovery'])
  templateType: DietTemplateType;

  @IsString()
  @Length(3, 150)
  name: string;

  @IsIn(['weight_loss', 'maintenance', 'muscle_gain'])
  goalType: DietGoalType;

  @IsOptional()
  @IsIn([
    '',
    'sodium_overload',
    'sugar_overload',
    'saturated_fat_overload',
    'calorie_overload',
    'general_reset',
  ])
  targetCondition?: '' | RecoveryConditionType;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  @Max(7)
  durationDays?: number;

  @IsString()
  @Length(10, 1000)
  description: string;

  @Transform(toInt)
  @IsInt()
  @Min(-1000)
  @Max(1000)
  calorieAdjustment: number;

  @Transform(toInt)
  @IsInt()
  @Min(10)
  @Max(60)
  proteinPct: number;

  @Transform(toInt)
  @IsInt()
  @Min(10)
  @Max(75)
  carbsPct: number;

  @Transform(toInt)
  @IsInt()
  @Min(10)
  @Max(60)
  fatPct: number;

  @IsString()
  @Length(5, 255)
  sourceCitation: string;
}

export class ReviewDietTemplateDto {
  @IsIn(['approved', 'pending'])
  reviewStatus: 'approved' | 'pending';
}

export class ToggleDietTemplateDto {
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  isActive?: boolean;
}
