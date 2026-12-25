// Feature N4 & N3: Sourced Diet Templates Seed Data
import {
  DietGoalType,
  DietTemplateType,
  RecoveryConditionType,
} from '../../areas/diet/models/diet-template.entity';

export interface SeedDietTemplateDefinition {
  templateKey: string;
  templateType: DietTemplateType;
  name: string;
  goalType: DietGoalType;
  targetCondition?: RecoveryConditionType | null;
  durationDays?: number | null;
  description: string;
  calorieAdjustment: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  sourceCitation: string;
  reviewStatus: 'approved' | 'pending';
  reviewedByRole: string;
  isActive: boolean;
}

export const SEED_DIET_TEMPLATES: SeedDietTemplateDefinition[] = [
  {
    templateKey: 'overall_weight_loss_moderate',
    templateType: 'overall_weekly',
    name: 'Moderate Calorie Deficit (WHO/AMDR Balanced)',
    goalType: 'weight_loss',
    targetCondition: null,
    durationDays: 7,
    description:
      'Sustainable -500 kcal daily deficit with elevated protein proportion (30% protein, 45% carbs, 25% fats) to preserve lean mass within clinical safe floors.',
    calorieAdjustment: -500,
    proteinPct: 30,
    carbsPct: 45,
    fatPct: 25,
    sourceCitation:
      'WHO Healthy Diet Fact Sheet & US National Academies AMDR (Protein 10–35%, Carbs 45–65%, Fat 20–35%)',
    reviewStatus: 'approved',
    reviewedByRole: 'admin_nutrition_review',
    isActive: true,
  },
  {
    templateKey: 'overall_maintenance_balanced',
    templateType: 'overall_weekly',
    name: 'Energy Maintenance & Glycemic Balance',
    goalType: 'maintenance',
    targetCondition: null,
    durationDays: 7,
    description:
      'Matches Total Daily Energy Expenditure (0 kcal offset) using whole grains, plant/dairy proteins, and low-added-sugar packaged staples (25% protein, 50% carbs, 25% fats).',
    calorieAdjustment: 0,
    proteinPct: 25,
    carbsPct: 50,
    fatPct: 25,
    sourceCitation:
      'Mifflin-St Jeor TDEE Maintenance Protocol & Dietary Guidelines 2020–2025 AMDR',
    reviewStatus: 'approved',
    reviewedByRole: 'admin_nutrition_review',
    isActive: true,
  },
  {
    templateKey: 'overall_muscle_gain_surplus',
    templateType: 'overall_weekly',
    name: 'Lean Strength & Recovery Surplus (+300 kcal)',
    goalType: 'muscle_gain',
    targetCondition: null,
    durationDays: 7,
    description:
      'Conservative +300 kcal controlled surplus paired with 30% protein, 45% carbohydrate energy, and 25% fat for lean strength gain.',
    calorieAdjustment: 300,
    proteinPct: 30,
    carbsPct: 45,
    fatPct: 25,
    sourceCitation:
      'ISSN Position Stand on Diets & Body Composition (Mifflin-St Jeor + 300 kcal Surplus)',
    reviewStatus: 'approved',
    reviewedByRole: 'admin_nutrition_review',
    isActive: true,
  },
  {
    templateKey: 'recovery_sodium_overload',
    templateType: 'recovery',
    name: 'Low-Sodium Hydration & Balance Reset',
    goalType: 'maintenance',
    targetCondition: 'sodium_overload',
    durationDays: 2,
    description:
      '2-day corrective plan prioritizing low-sodium catalog staples, adequate hydration, and potassium-rich whole-food choices after a high-sodium intake alert.',
    calorieAdjustment: 0,
    proteinPct: 25,
    carbsPct: 50,
    fatPct: 25,
    sourceCitation:
      'WHO Sodium Intake Guideline (<2 g/day sodium) & DASH Eating Plan Principles',
    reviewStatus: 'approved',
    reviewedByRole: 'nutrition_expert_review',
    isActive: true,
  },
  {
    templateKey: 'recovery_sugar_overload',
    templateType: 'recovery',
    name: 'Low-Glycemic Fiber Recovery Plan',
    goalType: 'maintenance',
    targetCondition: 'sugar_overload',
    durationDays: 2,
    description:
      '2-day corrective schedule focusing on low-added-sugar, higher-fiber, and balanced-protein foods to steady energy intake following a sugar threshold alert.',
    calorieAdjustment: 0,
    proteinPct: 30,
    carbsPct: 40,
    fatPct: 30,
    sourceCitation:
      'WHO Free Sugars Guideline (<10% total energy, <25 g ideal) & Dietary Fiber Recommendations',
    reviewStatus: 'approved',
    reviewedByRole: 'nutrition_expert_review',
    isActive: true,
  },
  {
    templateKey: 'recovery_saturated_fat_overload',
    templateType: 'recovery',
    name: 'Light Heart-Healthy Reset',
    goalType: 'maintenance',
    targetCondition: 'saturated_fat_overload',
    durationDays: 2,
    description:
      '2-day lower-saturated-fat schedule selecting lean proteins, oats, grains, and unsweetened staples after exceeding daily saturated fat guidance.',
    calorieAdjustment: 0,
    proteinPct: 28,
    carbsPct: 52,
    fatPct: 20,
    sourceCitation:
      'WHO Saturated Fatty Acid Guidance (<10% of total energy) & AHA Dietary Guidance',
    reviewStatus: 'approved',
    reviewedByRole: 'nutrition_expert_review',
    isActive: true,
  },
  {
    templateKey: 'recovery_calorie_overload',
    templateType: 'recovery',
    name: 'Gentle Calorie Rebalance',
    goalType: 'weight_loss',
    targetCondition: 'calorie_overload',
    durationDays: 1,
    description:
      'Gentle 1–3 day calorie reset (-300 kcal ceiling, strictly respecting safe clinical floors) using nutrient-dense, satiating catalog foods without crash restriction.',
    calorieAdjustment: -300,
    proteinPct: 30,
    carbsPct: 45,
    fatPct: 25,
    sourceCitation:
      'Dietary Guidelines for Americans 2020–2025 & Clinical Safe Calorie Floor Protocol',
    reviewStatus: 'approved',
    reviewedByRole: 'nutrition_expert_review',
    isActive: true,
  },
];
