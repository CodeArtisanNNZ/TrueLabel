// Feature N3: Recovery Diet Plan Controller
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Render,
  Req,
  Res,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthenticatedGuard } from '../../../common/guards/authenticated.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RecoveryDietService } from '../services/recovery-diet.service';
import {
  EvaluateRecoveryDto,
  QueryRecoveryPlansDto,
} from '../models/dto/recovery-diet.dto';

const SLOT_LABELS: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

const TRIGGER_LABELS: Record<string, string> = {
  nutrient_overload: 'Nutrient overload alert',
  allergen_reaction: 'Allergic reaction alert',
  recall_contamination: 'Recall or contamination alert',
  expired_or_flagged_batch: 'Expired or flagged batch alert',
};

@Controller('diet/recovery')
@UseGuards(AuthenticatedGuard, RolesGuard)
@Roles('consumer')
export class RecoveryDietController {
  constructor(private readonly recoveryDietService: RecoveryDietService) {}

  @Get()
  @Render('areas/diet/views/recovery')
  async getRecoveryHome(
    @Req() req: Request,
    @Query() query: QueryRecoveryPlansDto,
    @Query('error') error?: string,
    @Query('success') success?: string,
  ) {
    const userId = req.session.user.id;
    const [templates, plansPage] = await Promise.all([
      this.recoveryDietService.getApprovedRecoveryTemplates(),
      this.recoveryDietService.getUserRecoveryPlans(userId, query),
    ]);

    const decoratedPlans = plansPage.items.map((plan) => ({
      ...plan,
      triggerLabel: plan.triggerType
        ? TRIGGER_LABELS[plan.triggerType] || plan.triggerType
        : 'Nutrient overload alert',
      daysCount: plan.durationDays || 2,
    }));

    return {
      title: 'Recovery diet plans — TrueLabel',
      activeNav: 'diet',
      user: req.session.user,
      templates,
      plans: decoratedPlans,
      total: plansPage.total,
      page: plansPage.page,
      totalPages: plansPage.totalPages,
      hasNextPage: plansPage.hasNextPage,
      hasPrevPage: plansPage.hasPrevPage,
      error: error ? decodeURIComponent(error) : null,
      success: success ? decodeURIComponent(success) : null,
    };
  }

  @Post('generate')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async generateRecoveryPlan(
    @Body() dto: EvaluateRecoveryDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.recoveryDietService.generateRecoveryPlan(
        req.session.user.id,
        dto,
      );

      if (result.blocked) {
        if (result.requiresMedicalHelp) {
          return res.render('areas/diet/views/medical-help', {
            title: 'Seek medical help — TrueLabel',
            activeNav: 'diet',
            user: req.session.user,
            evaluation: result.evaluation,
            triggerLabel:
              TRIGGER_LABELS[dto.triggerType] || 'Food safety alert',
            alertRef: dto.alertRef || null,
            triggerSummary: dto.triggerSummary || null,
          });
        }
        return res.redirect(
          `/diet/recovery?error=${encodeURIComponent(result.evaluation.guidanceMessage)}`,
        );
      }

      const notice = result.sparseCatalogWarning
        ? `Recovery plan created. Note: ${result.sparseCatalogWarning}`
        : `${result.plan!.durationDays}-day recovery plan generated from an approved template.`;

      return res.redirect(
        `/diet/recovery/${result.plan!.id}?success=${encodeURIComponent(notice)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `/diet/recovery?error=${encodeURIComponent(err.message || 'Unable to generate recovery diet plan.')}`,
      );
    }
  }

  @Get(':id')
  @Render('areas/diet/views/recovery-detail')
  async getRecoveryPlanDetail(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Query('day') day?: string,
    @Query('success') success?: string,
    @Query('error') error?: string,
  ) {
    const plan = await this.recoveryDietService.getRecoveryPlanDetail(
      id,
      req.session.user.id,
    );
    const totalDays = Math.min(3, Math.max(1, plan.durationDays || 2));
    const showAllDays = day === 'all';
    const activeDay = showAllDays
      ? 0
      : Math.min(totalDays, Math.max(1, Number(day) || 1));

    const dayBuckets = Array.from({ length: totalDays }, (_, idx) => {
      const dayNum = idx + 1;
      const dayItems = (plan.items || [])
        .filter((i) => i.dayOfWeek === dayNum)
        .map((i) => ({
          ...i,
          slotLabel: SLOT_LABELS[i.mealSlot] || i.mealSlot,
        }));
      const totalDayCalories = Math.round(
        dayItems.reduce((sum, item) => sum + Number(item.calories || 0), 0),
      );
      return {
        dayNum,
        isActive: !showAllDays && activeDay === dayNum,
        totalDayCalories,
        items: dayItems,
      };
    });

    return {
      title: `Recovery plan #${plan.id} — TrueLabel`,
      activeNav: 'diet',
      user: req.session.user,
      plan,
      totalDays,
      dayBuckets,
      visibleDays: showAllDays
        ? dayBuckets
        : dayBuckets.filter((b) => b.dayNum === activeDay),
      activeDay,
      showAllDays,
      success: success ? decodeURIComponent(success) : null,
      error: error ? decodeURIComponent(error) : null,
    };
  }
}
