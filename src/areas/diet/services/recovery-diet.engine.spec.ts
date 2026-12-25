// Feature N3: RecoveryDietEngine Unit Tests (Pure Domain Engine)
import { RecoveryDietEngine } from './recovery-diet.engine';
import { PreferenceProfile } from '../../personal-food/models/preference-profile.entity';
import { FoodProduct } from '../../food-catalog/models/food-product.entity';

describe('RecoveryDietEngine (Unit Tests - N3)', () => {
  let engine: RecoveryDietEngine;

  const adultProfile: PreferenceProfile = {
    id: 1,
    userId: 5,
    allergies: ['Peanut'],
    dietaryPreferences: ['Vegetarian'],
    dislikedIngredients: [],
    calorieGoal: 2000,
    maxSugarPerServing: null,
    maxSodiumPerServing: null,
    minProteinPerServing: null,
    age: 29,
    gender: 'male',
    heightCm: 175,
    weightKg: 72,
    activityLevel: 'moderate',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const makeProduct = (
    id: number,
    name: string,
    score: number,
    ingredients: any[],
    nutritionFacts: any[],
    dietaryTags: string[] = ['Vegetarian'],
  ): FoodProduct =>
    ({
      id,
      name,
      category: 'Grains',
      status: 'active',
      qualityScore: score,
      servingSize: 100,
      servingUnit: 'g',
      dietaryTags,
      ingredients,
      nutritionFacts,
    }) as any;

  beforeEach(() => {
    engine = new RecoveryDietEngine();
  });

  it('blocks plan generation and returns "seek medical help" for allergen_reaction', () => {
    const res = engine.evaluateTrigger({
      triggerType: 'allergen_reaction',
      profile: adultProfile,
      durationDays: 2,
    });

    expect(res.canGeneratePlan).toBe(false);
    expect(res.requiresMedicalHelp).toBe(true);
    expect(res.headline.toLowerCase()).toContain('seek medical help');
    expect(res.immediateSteps.length).toBeGreaterThan(0);
  });

  it('blocks plan generation and returns "seek medical help" for recall_contamination and expired batches', () => {
    const recallRes = engine.evaluateTrigger({
      triggerType: 'recall_contamination',
      profile: adultProfile,
    });
    const batchRes = engine.evaluateTrigger({
      triggerType: 'expired_or_flagged_batch',
      profile: adultProfile,
    });

    expect(recallRes.canGeneratePlan).toBe(false);
    expect(recallRes.requiresMedicalHelp).toBe(true);
    expect(batchRes.canGeneratePlan).toBe(false);
    expect(batchRes.requiresMedicalHelp).toBe(true);
  });

  it('blocks underage (<18) users with consult notice even for nutrient_overload', () => {
    const res = engine.evaluateTrigger({
      triggerType: 'nutrient_overload',
      profile: { ...adultProfile, age: 16 },
      durationDays: 2,
    });

    expect(res.canGeneratePlan).toBe(false);
    expect(res.requiresProfessionalConsult).toBe(true);
    expect(res.headline.toLowerCase()).toContain('consult a healthcare professional');
  });

  it('rejects recovery durations outside 1–3 days', () => {
    const res = engine.evaluateTrigger({
      triggerType: 'nutrient_overload',
      profile: adultProfile,
      durationDays: 5,
    });

    expect(res.canGeneratePlan).toBe(false);
    expect(res.requiresMedicalHelp).toBe(false);
  });

  it('approves 2-day nutrient_overload recovery plan anchored safely to Mifflin-St Jeor TDEE', () => {
    const res = engine.evaluateTrigger({
      triggerType: 'nutrient_overload',
      profile: adultProfile,
      durationDays: 2,
      template: { calorieAdjustment: -300, proteinPct: 25, carbsPct: 50, fatPct: 25 },
      triggerSummary: 'Sodium 3.4g logged',
    });

    expect(res.canGeneratePlan).toBe(true);
    expect(res.safeDurationDays).toBe(2);
    expect(res.dailyCalorieTarget).toBeGreaterThanOrEqual(1500);
    expect(res.formulaDescription).toContain('Sodium 3.4g logged');
  });

  it('excludes peanut allergens and mislabelled vegetarian items and ranks lower-sodium foods first', () => {
    const catalog = [
      makeProduct(
        1,
        'Peanut Cracker',
        95,
        [{ name: 'Peanuts', isAllergen: true, allergenType: 'Peanut' }],
        [{ nutrient: 'Energy', amountPer100g: 400 }, { nutrient: 'Sodium', amountPer100g: 0.1 }],
      ),
      makeProduct(
        2,
        'Mislabelled Gelatin Cup',
        94,
        [{ name: 'Gelatin', isAllergen: false }],
        [{ nutrient: 'Energy', amountPer100g: 120 }, { nutrient: 'Sodium', amountPer100g: 0.05 }],
        ['Vegetarian'],
      ),
      makeProduct(
        3,
        'High-Sodium Instant Noodles',
        80,
        [{ name: 'Wheat Flour', isAllergen: false }],
        [{ nutrient: 'Energy', amountPer100g: 320 }, { nutrient: 'Sodium', amountPer100g: 2.2 }],
      ),
      makeProduct(
        4,
        'Low-Sodium Whole Oats',
        80,
        [{ name: 'Whole Oats', isAllergen: false }],
        [{ nutrient: 'Energy', amountPer100g: 360 }, { nutrient: 'Sodium', amountPer100g: 0.02 }],
      ),
    ];

    const schedule = engine.buildRecoverySchedule({
      durationDays: 2,
      dailyCalorieTarget: 2000,
      condition: 'sodium_overload',
      profile: adultProfile,
      catalogProducts: catalog,
    });

    expect(schedule.items).toHaveLength(8);
    expect(schedule.items.every((i) => i.productId !== 1 && i.productId !== 2)).toBe(true);
    expect(schedule.items[0].productId).toBe(4);
    expect(schedule.sparseCatalogWarning).toBeTruthy();
  });

  it('throws if zero conflict-free foods exist rather than substituting unsafe items', () => {
    const unsafeOnly = [
      makeProduct(
        1,
        'Peanut Bar',
        90,
        [{ name: 'Peanut Paste', isAllergen: true, allergenType: 'Peanut' }],
        [{ nutrient: 'Energy', amountPer100g: 400 }],
      ),
    ];

    expect(() =>
      engine.buildRecoverySchedule({
        durationDays: 1,
        dailyCalorieTarget: 1800,
        condition: 'sodium_overload',
        profile: adultProfile,
        catalogProducts: unsafeOnly,
      }),
    ).toThrow(/No conflict-free active catalog foods/);
  });
});
