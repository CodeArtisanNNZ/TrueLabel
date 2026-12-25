// Feature N3: RecoveryDietService Unit Tests
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RecoveryDietService } from './recovery-diet.service';
import { RecoveryDietEngine } from './recovery-diet.engine';
import { DietTemplate } from '../models/diet-template.entity';
import { DietPlan } from '../models/diet-plan.entity';
import { DietPlanItem } from '../models/diet-plan-item.entity';
import { FoodProduct } from '../../food-catalog/models/food-product.entity';
import { Ingredient } from '../../food-catalog/models/ingredient.entity';
import { NutritionFact } from '../../food-catalog/models/nutrition-fact.entity';
import { PreferenceService } from '../../personal-food/services/preference.service';

describe('RecoveryDietService (Unit Tests - N3)', () => {
  let service: RecoveryDietService;
  let templateRepo: any;
  let planRepo: any;
  let itemRepo: any;
  let productRepo: any;
  let ingredientRepo: any;
  let nutritionRepo: any;
  let preferenceService: any;

  const approvedTemplate = {
    id: 21,
    templateKey: 'recovery_sodium_overload',
    templateType: 'recovery',
    name: 'Low-Sodium Hydration & Balance Reset',
    goalType: 'maintenance',
    targetCondition: 'sodium_overload',
    durationDays: 2,
    calorieAdjustment: 0,
    proteinPct: 25,
    carbsPct: 50,
    fatPct: 25,
    sourceCitation: 'WHO Sodium Intake Guideline (<2 g/day sodium)',
    reviewStatus: 'approved',
    reviewedByRole: 'nutrition_expert_review',
    isActive: true,
  };

  beforeEach(async () => {
    templateRepo = {
      find: jest.fn().mockResolvedValue([approvedTemplate]),
    };
    planRepo = {
      create: jest.fn((d) => ({ id: 50, ...d })),
      save: jest.fn(async (d) => ({ id: 50, ...d })),
      findOne: jest.fn(),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    itemRepo = {
      create: jest.fn((d) => d),
      save: jest.fn(async (d) => d.map((row: any, i: number) => ({ id: i + 1, ...row }))),
    };
    productRepo = {
      find: jest.fn().mockResolvedValue([
        {
          id: 10,
          name: 'Plain Oats',
          category: 'Grains',
          status: 'active',
          qualityScore: 92,
          servingSize: 100,
          servingUnit: 'g',
          dietaryTags: ['Vegan'],
        },
      ]),
    };
    ingredientRepo = {
      find: jest.fn().mockResolvedValue([
        { name: 'Whole Oats', isAllergen: false, product: { id: 10 } },
      ]),
    };
    nutritionRepo = {
      find: jest.fn().mockResolvedValue([
        { nutrient: 'Energy', amountPer100g: 370, product: { id: 10 } },
        { nutrient: 'Sodium', amountPer100g: 0.02, product: { id: 10 } },
      ]),
    };
    preferenceService = {
      findOrCreate: jest.fn().mockResolvedValue({
        id: 1,
        userId: 5,
        allergies: ['Peanut'],
        dietaryPreferences: [],
        dislikedIngredients: [],
        age: 26,
        gender: 'male',
        heightCm: 175,
        weightKg: 70,
        activityLevel: 'moderate',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecoveryDietService,
        RecoveryDietEngine,
        { provide: getRepositoryToken(DietTemplate), useValue: templateRepo },
        { provide: getRepositoryToken(DietPlan), useValue: planRepo },
        { provide: getRepositoryToken(DietPlanItem), useValue: itemRepo },
        { provide: getRepositoryToken(FoodProduct), useValue: productRepo },
        { provide: getRepositoryToken(Ingredient), useValue: ingredientRepo },
        { provide: getRepositoryToken(NutritionFact), useValue: nutritionRepo },
        { provide: PreferenceService, useValue: preferenceService },
      ],
    }).compile();

    service = module.get<RecoveryDietService>(RecoveryDietService);
  });

  it('refuses to persist a plan for allergen_reaction and flags requiresMedicalHelp', async () => {
    const res = await service.generateRecoveryPlan(5, {
      triggerType: 'allergen_reaction',
      durationDays: 2,
    });

    expect(res.blocked).toBe(true);
    expect(res.requiresMedicalHelp).toBe(true);
    expect(planRepo.save).not.toHaveBeenCalled();
  });

  it('generates and persists a 2-day recovery plan citing the approved template', async () => {
    const res = await service.generateRecoveryPlan(5, {
      triggerType: 'nutrient_overload',
      nutrientCondition: 'sodium_overload',
      durationDays: 2,
      alertRef: 'N2-ALERT-42',
      triggerSummary: 'Sodium 3.1g exceeded 2.0g ceiling',
    });

    expect(res.blocked).toBe(false);
    expect(res.plan?.planType).toBe('recovery');
    expect(res.plan?.durationDays).toBe(2);
    expect(res.plan?.templateNameSnapshot).toBe(approvedTemplate.name);
    expect(res.plan?.templateCitationSnapshot).toContain('WHO Sodium Intake Guideline');
    expect(res.plan?.triggerAlertRef).toBe('N2-ALERT-42');
    expect(res.plan?.items).toHaveLength(8);
  });

  it('throws BadRequestException when no approved recovery template exists', async () => {
    templateRepo.find.mockResolvedValue([]);

    await expect(
      service.generateRecoveryPlan(5, {
        triggerType: 'nutrient_overload',
        nutrientCondition: 'sodium_overload',
        durationDays: 2,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces owner-only privacy and throws NotFoundException on missing recovery plan', async () => {
    planRepo.findOne.mockResolvedValue({ id: 50, userId: 99, planType: 'recovery', items: [] });
    await expect(service.getRecoveryPlanDetail(50, 5)).rejects.toThrow(ForbiddenException);

    planRepo.findOne.mockResolvedValue(null);
    await expect(service.getRecoveryPlanDetail(999, 5)).rejects.toThrow(NotFoundException);
  });

  it('handles N2 domain event hook by refusing auto-plans on recalls/allergens', async () => {
    const urgent = await service.handleHarmfulIntakeAlertEvent({
      userId: 5,
      triggerType: 'recall_contamination',
      summary: 'Recalled batch',
    });
    const nutrient = await service.handleHarmfulIntakeAlertEvent({
      userId: 5,
      triggerType: 'nutrient_overload',
      nutrientCondition: 'sugar_overload',
      summary: 'Excess sugar logged',
    });

    expect(urgent.action).toBe('medical_help_required');
    expect(nutrient.action).toBe('recovery_eligible');
  });
});
