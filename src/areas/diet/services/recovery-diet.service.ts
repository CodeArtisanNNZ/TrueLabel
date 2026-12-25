// Feature N3: Recovery Diet Plan Orchestrator
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { In, Repository } from 'typeorm';
import {
  DOMAIN_EVENTS,
  HarmfulIntakeAlertEvent,
} from '../../../common/events/domain-events';
import {
  DietTemplate,
  RecoveryConditionType,
} from '../models/diet-template.entity';
import { DietPlan } from '../models/diet-plan.entity';
import { DietPlanItem } from '../models/diet-plan-item.entity';
import {
  EvaluateRecoveryDto,
  QueryRecoveryPlansDto,
} from '../models/dto/recovery-diet.dto';
import { FoodProduct } from '../../food-catalog/models/food-product.entity';
import { Ingredient } from '../../food-catalog/models/ingredient.entity';
import { NutritionFact } from '../../food-catalog/models/nutrition-fact.entity';
import { PreferenceService } from '../../personal-food/services/preference.service';
import {
  RecoveryDietEngine,
  RecoveryTriggerEvaluation,
} from './recovery-diet.engine';

export interface PaginatedRecoveryPlansResult {
  items: DietPlan[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

@Injectable()
export class RecoveryDietService {
  private readonly logger = new Logger(RecoveryDietService.name);
  private readonly fallbackEngine = new RecoveryDietEngine();

  constructor(
    @InjectRepository(DietTemplate)
    private readonly templateRepo: Repository<DietTemplate>,
    @InjectRepository(DietPlan)
    private readonly planRepo: Repository<DietPlan>,
    @InjectRepository(DietPlanItem)
    private readonly itemRepo: Repository<DietPlanItem>,
    @InjectRepository(FoodProduct)
    private readonly productRepo: Repository<FoodProduct>,
    @InjectRepository(Ingredient)
    private readonly ingredientRepo: Repository<Ingredient>,
    @InjectRepository(NutritionFact)
    private readonly nutritionRepo: Repository<NutritionFact>,
    private readonly preferenceService: PreferenceService,
    @Optional() private readonly engine?: RecoveryDietEngine,
  ) {}

  private get recoveryEngine(): RecoveryDietEngine {
    return this.engine || this.fallbackEngine;
  }

  /**
   * Load only active, approved recovery templates for Feature N3.
   */
  async getApprovedRecoveryTemplates(): Promise<DietTemplate[]> {
    return this.templateRepo.find({
      where: {
        templateType: 'recovery',
        isActive: true,
        reviewStatus: 'approved',
      },
      order: { id: 'ASC' },
    });
  }

  async getUserRecoveryPlans(
    userId: number,
    query: QueryRecoveryPlansDto = {},
  ): Promise<PaginatedRecoveryPlansResult> {
    const requestedPage = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(20, Math.max(1, Number(query.limit) || 6));
    const where = { userId, planType: 'recovery' as const };
    const selectFields: Array<keyof DietPlan> = [
      'id',
      'userId',
      'templateId',
      'planType',
      'goal',
      'durationDays',
      'triggerType',
      'triggerAlertRef',
      'triggerSummary',
      'templateNameSnapshot',
      'templateCitationSnapshot',
      'targetCalories',
      'targetProteinGrams',
      'targetCarbsGrams',
      'targetFatGrams',
      'startDate',
      'endDate',
      'status',
      'adherencePercentage',
      'createdAt',
    ];

    let [items, total] = await this.planRepo.findAndCount({
      where,
      select: selectFields,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (requestedPage - 1) * limit,
      take: limit,
    });

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const clampedPage = Math.min(requestedPage, totalPages);

    if (total > 0 && requestedPage > totalPages) {
      [items, total] = await this.planRepo.findAndCount({
        where,
        select: selectFields,
        order: { createdAt: 'DESC', id: 'DESC' },
        skip: (clampedPage - 1) * limit,
        take: limit,
      });
    }

    return {
      items,
      total,
      page: clampedPage,
      limit,
      totalPages,
      hasNextPage: clampedPage < totalPages,
      hasPrevPage: clampedPage > 1,
    };
  }

  async evaluateRecoveryTrigger(
    userId: number,
    dto: EvaluateRecoveryDto,
  ): Promise<{
    evaluation: RecoveryTriggerEvaluation;
    matchedTemplate: DietTemplate | null;
  }> {
    const [profile, templates] = await Promise.all([
      this.preferenceService.findOrCreate(userId),
      this.getApprovedRecoveryTemplates(),
    ]);

    const condition = (dto.nutrientCondition || 'sodium_overload') as RecoveryConditionType;
    const matchedTemplate =
      dto.triggerType === 'nutrient_overload'
        ? this.pickApprovedTemplate(templates, dto.templateId, condition)
        : null;

    const evaluation = this.recoveryEngine.evaluateTrigger({
      triggerType: dto.triggerType,
      profile,
      durationDays: dto.durationDays,
      template: matchedTemplate,
      triggerSummary: dto.triggerSummary,
    });

    return { evaluation, matchedTemplate };
  }

  async generateRecoveryPlan(
    userId: number,
    dto: EvaluateRecoveryDto,
  ): Promise<{
    blocked: boolean;
    requiresMedicalHelp: boolean;
    evaluation: RecoveryTriggerEvaluation;
    plan?: DietPlan;
    sparseCatalogWarning?: string | null;
  }> {
    const [profile, templates, catalogProducts] = await Promise.all([
      this.preferenceService.findOrCreate(userId),
      this.getApprovedRecoveryTemplates(),
      this.loadActiveHydratedProducts(),
    ]);

    const condition = (dto.nutrientCondition || 'sodium_overload') as RecoveryConditionType;
    const template =
      dto.triggerType === 'nutrient_overload'
        ? this.pickApprovedTemplate(templates, dto.templateId, condition)
        : null;

    const evaluation = this.recoveryEngine.evaluateTrigger({
      triggerType: dto.triggerType,
      profile,
      durationDays: dto.durationDays,
      template,
      triggerSummary: dto.triggerSummary,
    });

    // Allergen reactions, recalls, expired batches, and underage users never persist a plan
    if (!evaluation.canGeneratePlan) {
      return {
        blocked: true,
        requiresMedicalHelp: evaluation.requiresMedicalHelp,
        evaluation,
      };
    }

    if (!template) {
      throw new BadRequestException(
        'No approved, active recovery diet template is available for this condition. Ask an admin or inspector to approve a recovery template first.',
      );
    }

    const schedule = this.recoveryEngine.buildRecoverySchedule({
      durationDays: evaluation.safeDurationDays,
      dailyCalorieTarget: evaluation.dailyCalorieTarget,
      condition: template.targetCondition || condition,
      profile,
      catalogProducts,
    });

    const startDateStr = new Date().toISOString().slice(0, 10);
    const startObj = new Date(`${startDateStr}T00:00:00Z`);
    const endObj = new Date(
      startObj.getTime() + (evaluation.safeDurationDays - 1) * 24 * 60 * 60 * 1000,
    );
    const endDateStr = endObj.toISOString().slice(0, 10);

    const planEntity = this.planRepo.create({
      userId,
      templateId: template.id,
      planType: 'recovery',
      goal: template.goalType,
      durationDays: evaluation.safeDurationDays,
      triggerType: dto.triggerType,
      triggerAlertRef: dto.alertRef?.trim() || null,
      triggerSummary:
        dto.triggerSummary?.trim() ||
        `Nutrient-based alert (${(template.targetCondition || condition).replace(/_/g, ' ')})`,
      templateNameSnapshot: template.name,
      templateCitationSnapshot: `${template.sourceCitation} (${template.reviewedByRole || 'approved review'})`,
      bmr: evaluation.bmr,
      tdee: evaluation.tdee,
      targetCalories: evaluation.dailyCalorieTarget,
      targetProteinGrams: evaluation.targetProteinGrams,
      targetCarbsGrams: evaluation.targetCarbsGrams,
      targetFatGrams: evaluation.targetFatGrams,
      formulaDescription: evaluation.formulaDescription,
      startDate: startDateStr,
      endDate: endDateStr,
      status: 'active',
      adherencePercentage: 0,
      adherenceSource: 'meal_checkoff',
    });

    const savedPlan = await this.planRepo.save(planEntity);
    const itemEntities = schedule.items.map((spec) =>
      this.itemRepo.create({
        ...spec,
        dietPlanId: savedPlan.id,
        isSwapped: false,
        originalProductId: null,
        originalProductName: null,
        isCompleted: false,
        completedAt: null,
      }),
    );
    savedPlan.items = await this.itemRepo.save(itemEntities);

    return {
      blocked: false,
      requiresMedicalHelp: false,
      evaluation,
      plan: savedPlan,
      sparseCatalogWarning: schedule.sparseCatalogWarning,
    };
  }

  async getRecoveryPlanDetail(planId: number, userId: number): Promise<DietPlan> {
    const plan = await this.planRepo.findOne({
      where: { id: planId, planType: 'recovery' },
      relations: ['items'],
    });
    if (!plan) {
      throw new NotFoundException(`Recovery diet plan #${planId} was not found.`);
    }
    if (plan.userId !== userId) {
      throw new ForbiddenException(
        'Recovery diet plans are private and may only be accessed by their owner.',
      );
    }

    const slotOrder: Record<string, number> = {
      breakfast: 1,
      lunch: 2,
      dinner: 3,
      snack: 4,
    };
    plan.items = (plan.items || []).sort((a, b) => {
      if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
      return (slotOrder[a.mealSlot] || 9) - (slotOrder[b.mealSlot] || 9);
    });

    return plan;
  }

  /**
   * Event hook ready for Member B's Feature N2 (`HarmfulIntakeAlert`).
   * Strictly triages alerts and never auto-generates plans for allergen or recall incidents.
   */
  @OnEvent(DOMAIN_EVENTS.HARMFUL_INTAKE_ALERT_CREATED)
  async handleHarmfulIntakeAlertEvent(
    event: HarmfulIntakeAlertEvent,
  ): Promise<{ action: 'medical_help_required' | 'recovery_eligible' }> {
    if (!event || event.triggerType !== 'nutrient_overload') {
      this.logger.warn(
        `N3 safety gate: user #${event?.userId} alert (${event?.triggerType}) requires medical help — no diet plan generated.`,
      );
      return { action: 'medical_help_required' };
    }

    this.logger.log(
      `N3 recovery plan eligible for user #${event.userId} (${event.nutrientCondition || 'general_reset'}).`,
    );
    return { action: 'recovery_eligible' };
  }

  private pickApprovedTemplate(
    templates: DietTemplate[],
    requestedId: number | undefined,
    condition: RecoveryConditionType,
  ): DietTemplate | null {
    if (requestedId) {
      return templates.find((t) => t.id === requestedId) || null;
    }
    return (
      templates.find((t) => t.targetCondition === condition) ||
      templates[0] ||
      null
    );
  }

  private async loadActiveHydratedProducts(maxItems: number = 120): Promise<FoodProduct[]> {
    const products = await this.productRepo.find({
      where: { status: 'active' },
      order: { qualityScore: 'DESC' },
      take: maxItems,
    });
    if (products.length === 0) return [];

    const ids = products.map((p) => p.id);
    const [ingredients, nutritionFacts] = await Promise.all([
      this.ingredientRepo.find({
        where: { product: { id: In(ids) } } as any,
        relations: ['product'],
      }),
      this.nutritionRepo.find({
        where: { product: { id: In(ids) } } as any,
        relations: ['product'],
      }),
    ]);

    const ingMap = new Map<number, Ingredient[]>();
    for (const ing of ingredients) {
      const pid = typeof ing.product === 'number' ? ing.product : ing.product?.id;
      if (!pid) continue;
      if (!ingMap.has(pid)) ingMap.set(pid, []);
      ingMap.get(pid)!.push(ing);
    }

    const nutMap = new Map<number, NutritionFact[]>();
    for (const nf of nutritionFacts) {
      const pid = typeof nf.product === 'number' ? nf.product : nf.product?.id;
      if (!pid) continue;
      if (!nutMap.has(pid)) nutMap.set(pid, []);
      nutMap.get(pid)!.push(nf);
    }

    return products.map((p) => {
      p.ingredients = ingMap.get(p.id) || [];
      p.nutritionFacts = nutMap.get(p.id) || [];
      return p;
    });
  }
}
