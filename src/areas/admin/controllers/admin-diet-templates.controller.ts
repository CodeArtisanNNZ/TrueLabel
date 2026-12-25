// Feature N3 & N4: Admin & Inspector Diet Templates Governance Controller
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
import { DietTemplateService } from '../services/diet-template.service';
import {
  CreateDietTemplateDto,
  QueryDietTemplatesDto,
  ReviewDietTemplateDto,
} from '../models/dto/diet-template.dto';

const CONDITION_LABELS: Record<string, string> = {
  sodium_overload: 'High sodium',
  sugar_overload: 'High sugar',
  saturated_fat_overload: 'High saturated fat',
  calorie_overload: 'Calorie excess',
  general_reset: 'General nutrient reset',
};

@Controller('admin/diet-templates')
@UseGuards(AuthenticatedGuard, RolesGuard)
export class AdminDietTemplatesController {
  constructor(private readonly dietTemplateService: DietTemplateService) {}

  @Get()
  @Roles('admin', 'inspector')
  @Render('areas/admin/views/diet-templates')
  async listTemplates(
    @Query() query: QueryDietTemplatesDto,
    @Req() req: Request,
    @Query('success') success?: string,
    @Query('error') error?: string,
  ) {
    const user = req.session.user;
    const result = await this.dietTemplateService.searchTemplates(query);
    const decorated = result.items.map((t) => ({
      ...t,
      isRecovery: t.templateType === 'recovery',
      isApproved: t.reviewStatus === 'approved',
      conditionLabel: t.targetCondition
        ? CONDITION_LABELS[t.targetCondition] || t.targetCondition
        : '—',
    }));

    return {
      title: 'Diet templates & review queue — TrueLabel',
      activeNav: 'diet-templates',
      user,
      canManageTemplates: user.role === 'admin',
      canReviewTemplates: user.role === 'admin' || user.role === 'inspector',
      templates: decorated,
      stats: result.stats,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPrevPage: result.hasPrevPage,
      currentFilter: {
        templateType: query.templateType || 'all',
        reviewStatus: query.reviewStatus || 'all',
        q: query.q || '',
      },
      queryParams: new URLSearchParams({
        ...(query.templateType && query.templateType !== 'all'
          ? { templateType: query.templateType }
          : {}),
        ...(query.reviewStatus && query.reviewStatus !== 'all'
          ? { reviewStatus: query.reviewStatus }
          : {}),
        ...(query.q ? { q: query.q } : {}),
      }).toString(),
      success: success ? decodeURIComponent(success) : null,
      error: error ? decodeURIComponent(error) : null,
    };
  }

  @Post('create')
  @Roles('admin')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createTemplate(
    @Body() dto: CreateDietTemplateDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const created = await this.dietTemplateService.createTemplate(dto, {
        id: req.session.user.id,
        role: req.session.user.role,
      });
      return res.redirect(
        `/admin/diet-templates?success=${encodeURIComponent(`Template "${created.name}" created (pending review).`)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `/admin/diet-templates?error=${encodeURIComponent(err.message || 'Unable to create diet template.')}`,
      );
    }
  }

  @Post(':id/review')
  @Roles('admin', 'inspector')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async reviewTemplate(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewDietTemplateDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const updated = await this.dietTemplateService.reviewTemplate(
        id,
        dto.reviewStatus,
        { id: req.session.user.id, role: req.session.user.role },
      );
      return res.redirect(
        `/admin/diet-templates?success=${encodeURIComponent(`Template "${updated.name}" marked ${updated.reviewStatus}.`)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `/admin/diet-templates?error=${encodeURIComponent(err.message || 'Unable to update review status.')}`,
      );
    }
  }

  @Post(':id/toggle')
  @Roles('admin')
  async toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    try {
      const updated = await this.dietTemplateService.toggleTemplateActive(id);
      return res.redirect(
        `/admin/diet-templates?success=${encodeURIComponent(`Template "${updated.name}" ${updated.isActive ? 'activated' : 'paused'}.`)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `/admin/diet-templates?error=${encodeURIComponent(err.message || 'Unable to toggle template status.')}`,
      );
    }
  }
}
