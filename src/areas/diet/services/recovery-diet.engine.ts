// Feature N3: Pure Recovery Diet Plan Engine (Zero DB Dependencies)
import { Injectable } from '@nestjs/common';
import { FoodProduct } from '../../food-catalog/models/food-product.entity';
import { PreferenceProfile } from '../../personal-food/models/preference-profile.entity';
import { ConflictEvaluatorService } from '../../personal-food/services/conflict-evaluator.service';
import { CompatibilityCheckerService } from '../../personal-food/services/compatibility-checker.service';
import { MetabolicCalculatorService } from '../../personal-food/services/metabolic-calculator.service';
import {
  DietTemplate,
  RecoveryConditionType,
} from '../models/diet-template.entity';
import { MealSlotType } from '../models/diet-plan-item.entity';
import { GeneratedMealItemSpec } from './diet-generator.engine';

export type RecoveryAlertTriggerType =
  | 'nutrient_overload'
  | 'allergen_reaction'
  | 'recall_contamination'
  | 'expired_or_flagged_batch';

export interface RecoveryTriggerEvaluation {
  triggerType: RecoveryAlertTriggerType;
  canGeneratePlan: boolean;
  requiresMedicalHelp: boolean;
  requiresProfessionalConsult: boolean;
  headline: string;
  guidanceMessage: string;
  immediateSteps: string[];
  safeDurationDays: number;
  dailyCalorieTarget: number;
  targetProteinGrams: number;
  targetCarbsGrams: number;
  targetFatGrams: number;
  bmr: number;
  tdee: number;
  formulaDescription: string;
}

export interface RecoveryScheduleResult {
  items: GeneratedMealItemSpec[];
  sparseCatalogWarning: string | null;
  safeFoodsPoolCount: number;
}

const SLOT_RATIOS: Array<{ slot: MealSlotType; share: number }> = [
  { slot: 'breakfast', share: 0.25 },
  { slot: 'lunch', share: 0.35 },
  { slot: 'dinner', share: 0.3 },
  { slot: 'snack', share: 0.1 },
];

/**
 * Pure zero-DB engine for Feature N3: Recovery Diet Plan.
 * - Blocks plan generation for allergen reactions, recalls/contamination, and expired/flagged batches,
 *   returning urgent "seek medical help" guidance instead.
 * - For nutrient-overload alerts, builds a 1–3 day corrective plan from approved recovery templates
 *   using only conflict-free, tag-consistent catalog foods.
 */
@Injectable()
export class RecoveryDietEngine {
  private readonly conflictEvaluator = new ConflictEvaluatorService();
  private readonly compatibilityChecker = new CompatibilityCheckerService();
  private readonly metabolicCalculator = new MetabolicCalculatorService();

  evaluateTrigger(params: {
    triggerType: RecoveryAlertTriggerType;
    profile: PreferenceProfile | null;
    durationDays?: number;
    template?: Partial<DietTemplate> | null;
    triggerSummary?: string | null;
  }): RecoveryTriggerEvaluation {
    const { triggerType, profile, template, triggerSummary } = params;

    // Non-nutrient safety alerts MUST NEVER generate a diet plan
    if (triggerType === 'allergen_reaction') {
      return {
        triggerType,
        canGeneratePlan: false,
        requiresMedicalHelp: true,
        requiresProfessionalConsult: true,
        headline: 'Seek medical help immediately',
        guidanceMessage:
          'Allergic reactions cannot be managed with a recovery diet plan. Seek medical help promptly, and call emergency services immediately if you experience swelling, trouble breathing, dizziness, or throat tightness.',
        immediateSteps: [
          'Stop eating the suspected food immediately and keep the package for ingredient reference.',
          'Follow your prescribed allergy action plan (such as an epinephrine auto-injector if prescribed).',
          'Seek medical help immediately if symptoms worsen or involve breathing, lips, tongue, or hives.',
        ],
        safeDurationDays: 0,
        dailyCalorieTarget: 0,
        targetProteinGrams: 0,
        targetCarbsGrams: 0,
        targetFatGrams: 0,
        bmr: 0,
        tdee: 0,
        formulaDescription: 'Plan generation blocked by allergen-reaction safety gate.',
      };
    }

    if (triggerType === 'recall_contamination' || triggerType === 'expired_or_flagged_batch') {
      const label =
        triggerType === 'recall_contamination'
          ? 'recalled or potentially contaminated food'
          : 'expired or flagged food batch';
      return {
        triggerType,
        canGeneratePlan: false,
        requiresMedicalHelp: true,
        requiresProfessionalConsult: true,
        headline: 'Seek medical help — do not use a diet plan',
        guidanceMessage: `Exposure to a ${label} is a food-safety incident, not a nutrient imbalance. No recovery diet plan will be generated. Seek medical help if you feel unwell, have fever, vomiting, severe stomach pain, or dehydration.`,
        immediateSteps: [
          'Do not consume any remaining portions of the affected food or batch; seal and isolate the package.',
          'Record the batch code, purchase location, and time consumed in case a clinician or inspector asks.',
          'Seek medical help promptly if symptoms develop — especially for children, older adults, pregnant people, or immunocompromised individuals.',
        ],
        safeDurationDays: 0,
        dailyCalorieTarget: 0,
        targetProteinGrams: 0,
        targetCarbsGrams: 0,
        targetFatGrams: 0,
        bmr: 0,
        tdee: 0,
        formulaDescription: `Plan generation blocked by ${triggerType} food-safety gate.`,
      };
    }

    // Validate 1–3 day recovery window
    const requestedDays =
      params.durationDays !== undefined && params.durationDays !== null
        ? Number(params.durationDays)
        : Number(template?.durationDays || 2);
    if (!Number.isInteger(requestedDays) || requestedDays < 1 || requestedDays > 3) {
      return {
        triggerType,
        canGeneratePlan: false,
        requiresMedicalHelp: false,
        requiresProfessionalConsult: false,
        headline: 'Choose a recovery length of 1 to 3 days',
        guidanceMessage:
          'Corrective nutrient recovery plans are limited to 1–3 days so they remain short-term and safe.',
        immediateSteps: [],
        safeDurationDays: 0,
        dailyCalorieTarget: 0,
        targetProteinGrams: 0,
        targetCarbsGrams: 0,
        targetFatGrams: 0,
        bmr: 0,
        tdee: 0,
        formulaDescription: 'Duration outside allowed 1–3 day recovery range.',
      };
    }

    // Underage safety gate (matches N4)
    if (profile?.age && profile.age < 18) {
      return {
        triggerType,
        canGeneratePlan: false,
        requiresMedicalHelp: false,
        requiresProfessionalConsult: true,
        headline: 'Consult a healthcare professional',
        guidanceMessage:
          'Automated recovery diet plans are disabled for users under 18 years old. Consult a pediatrician or qualified dietitian for age-appropriate guidance.',
        immediateSteps: [],
        safeDurationDays: 0,
        dailyCalorieTarget: 0,
        targetProteinGrams: 0,
        targetCarbsGrams: 0,
        targetFatGrams: 0,
        bmr: 0,
        tdee: 0,
        formulaDescription: 'Plan generation blocked by underage (<18) safety gate.',
      };
    }

    const metabolic = this.metabolicCalculator.calculateMetabolicPlan(profile);
    const gender = String(profile?.gender || 'other').toLowerCase();
    const safeFloor = gender === 'male' ? 1500 : 1200;

    // Anchor recovery calories to user's Mifflin-St Jeor TDEE when available,
    // or a conservative 2000 kcal clinical reference baseline when body metrics are incomplete.
    const bmr = metabolic.isCalculated && metabolic.bmr ? metabolic.bmr : 1550;
    const tdee = metabolic.isCalculated && metabolic.tdee ? metabolic.tdee : 2000;
    const rawOffset = Number(template?.calorieAdjustment ?? 0);
    // Keep recovery gentle — never exceed a -500 kcal offset
    const gentleOffset = Math.max(-500, Math.min(300, rawOffset));
    const dailyCalorieTarget = Math.max(safeFloor, Math.round(tdee + gentleOffset));

    const proteinPct = Number(template?.proteinPct ?? 25);
    const carbsPct = Number(template?.carbsPct ?? 50);
    const fatPct = Number(template?.fatPct ?? 25);

    const targetProteinGrams = Math.round((dailyCalorieTarget * (proteinPct / 100)) / 4);
    const targetCarbsGrams = Math.round((dailyCalorieTarget * (carbsPct / 100)) / 4);
    const targetFatGrams = Math.round((dailyCalorieTarget * (fatPct / 100)) / 9);

    const basisText = metabolic.isCalculated
      ? `Mifflin-St Jeor TDEE ${tdee} kcal`
      : '2000 kcal reference baseline (complete body metrics in profile to personalize further)';
    const reasonText = triggerSummary?.trim() ? ` | Alert: ${triggerSummary.trim()}` : '';

    return {
      triggerType,
      canGeneratePlan: true,
      requiresMedicalHelp: false,
      requiresProfessionalConsult: false,
      headline: 'Eligible for a short-term recovery plan',
      guidanceMessage: `A ${requestedDays}-day corrective schedule can be generated using an approved recovery template and conflict-free catalog foods.`,
      immediateSteps: [],
      safeDurationDays: requestedDays,
      dailyCalorieTarget,
      targetProteinGrams,
      targetCarbsGrams,
      targetFatGrams,
      bmr,
      tdee,
      formulaDescription: `Recovery plan (${requestedDays}d) anchored to ${basisText}, offset ${gentleOffset >= 0 ? `+${gentleOffset}` : gentleOffset} kcal, safe floor ${safeFloor} kcal -> ${dailyCalorieTarget} kcal/day (${proteinPct}% P / ${carbsPct}% C / ${fatPct}% F)${reasonText}.`,
    };
  }

  buildRecoverySchedule(params: {
    durationDays: number;
    dailyCalorieTarget: number;
    condition: RecoveryConditionType;
    profile: PreferenceProfile | null;
    catalogProducts: FoodProduct[];
  }): RecoveryScheduleResult {
    const { durationDays, dailyCalorieTarget, condition, profile, catalogProducts } = params;

    // Strictly exclude any product that conflicts with allergies, diets, dislikes, or label tags
    const safeFoods = (catalogProducts || []).filter((product) => {
      if (!product || product.status !== 'active') return false;
      const conflict = this.conflictEvaluator.evaluateProductConflict(profile, product);
      if (conflict.hasAllergenConflict || conflict.hasDietaryConflict) return false;
      const tagAudit = this.compatibilityChecker.auditDietaryTagConsistency(product);
      if (tagAudit.some((t) => !t.consistent)) return false;
      return true;
    });

    if (safeFoods.length === 0) {
      throw new Error(
        'No conflict-free active catalog foods match your allergy and dietary profile. No unsafe foods were substituted.',
      );
    }

    const ranked = [...safeFoods].sort(
      (a, b) =>
        this.scoreFoodForCondition(b, condition) -
        this.scoreFoodForCondition(a, condition),
    );

    const items: GeneratedMealItemSpec[] = [];
    for (let day = 1; day <= durationDays; day++) {
      for (let slotIdx = 0; slotIdx < SLOT_RATIOS.length; slotIdx++) {
        const { slot, share } = SLOT_RATIOS[slotIdx];
        const chosen = ranked[(day - 1 + slotIdx) % ranked.length];
        const desiredCalories = Math.round(dailyCalorieTarget * share);
        const macros = this.scaleProductToCalories(chosen, desiredCalories);

        items.push({
          dayOfWeek: day,
          mealSlot: slot,
          productId: chosen.id,
          productNameSnapshot: chosen.name,
          productCategorySnapshot: chosen.category,
          portionGrams: macros.portionGrams,
          servingUnit: chosen.servingUnit || 'g',
          calories: macros.calories,
          proteinGrams: macros.proteinGrams,
          carbsGrams: macros.carbsGrams,
          fatGrams: macros.fatGrams,
        });
      }
    }

    const sparseCatalogWarning =
      safeFoods.length < 4
        ? `Only ${safeFoods.length} conflict-free active catalog food(s) matched your profile, so some meals repeat across the recovery window.`
        : null;

    return {
      items,
      sparseCatalogWarning,
      safeFoodsPoolCount: safeFoods.length,
    };
  }

  private scoreFoodForCondition(
    product: FoodProduct,
    condition: RecoveryConditionType,
  ): number {
    const baseScore = Number(product.qualityScore) || 50;
    const sodium = this.getNutrientPer100g(product, ['salt', 'sodium']);
    const sugar = this.getNutrientPer100g(product, ['sugar', 'sugars']);
    const satFat = this.getNutrientPer100g(product, ['saturated fat', 'sat fat']);
    const fiber = this.getNutrientPer100g(product, ['fiber', 'fibre']);
    const kcal = this.getNutrientPer100g(product, ['energy', 'calorie']);

    switch (condition) {
      case 'sodium_overload':
        return baseScore - (sodium !== null ? sodium * 25 : 8);
      case 'sugar_overload':
        return (
          baseScore -
          (sugar !== null ? sugar * 2.5 : 8) +
          (fiber !== null ? fiber * 3 : 0)
        );
      case 'saturated_fat_overload':
        return baseScore - (satFat !== null ? satFat * 6 : 8);
      case 'calorie_overload':
        return baseScore - (kcal !== null ? Math.max(0, kcal - 120) * 0.08 : 5);
      default:
        return baseScore;
    }
  }

  private scaleProductToCalories(
    product: FoodProduct,
    desiredCalories: number,
  ): {
    portionGrams: number;
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  } {
    const kcalPer100 = this.getNutrientPer100g(product, ['energy', 'calorie']) ?? 150;
    const proteinPer100 = this.getNutrientPer100g(product, ['protein']) ?? 5;
    const carbsPer100 = this.getNutrientPer100g(product, ['carbohydrate', 'carbs']) ?? 18;
    const fatPer100 = this.getNutrientPer100g(product, ['fat']) ?? 3;

    const safeKcal100 = kcalPer100 > 20 ? kcalPer100 : 120;
    const rawPortion = (desiredCalories / safeKcal100) * 100;
    const portionGrams = Math.round(Math.min(450, Math.max(40, rawPortion)));
    const factor = portionGrams / 100;

    return {
      portionGrams,
      calories: Math.round(safeKcal100 * factor),
      proteinGrams: Math.round(proteinPer100 * factor * 10) / 10,
      carbsGrams: Math.round(carbsPer100 * factor * 10) / 10,
      fatGrams: Math.round(fatPer100 * factor * 10) / 10,
    };
  }

  private getNutrientPer100g(product: FoodProduct, aliases: string[]): number | null {
    const facts = product.nutritionFacts || [];
    const fact = facts.find((f) => {
      const lower = (f.nutrient || '').toLowerCase();
      if (aliases.length === 1 && aliases[0] === 'fat' && lower.includes('saturated')) {
        return false;
      }
      return aliases.some((a) => lower === a || lower.includes(a));
    });
    if (!fact || fact.amountPer100g === null || fact.amountPer100g === undefined) {
      return null;
    }
    return Number(fact.amountPer100g);
  }
}
