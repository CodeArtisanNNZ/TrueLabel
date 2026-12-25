// Feature N3 & N4: Admin/Inspector Diet Template Governance Service
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DietTemplate } from '../../diet/models/diet-template.entity';
import {
  CreateDietTemplateDto,
  QueryDietTemplatesDto,
} from '../models/dto/diet-template.dto';

export interface DietTemplateStats {
  total: number;
  approved: number;
  pending: number;
  recovery: number;
  overallWeekly: number;
}

export interface PaginatedDietTemplatesResult {
  items: DietTemplate[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  stats: DietTemplateStats;
}

@Injectable()
export class DietTemplateService {
  constructor(
    @InjectRepository(DietTemplate)
    private readonly templateRepo: Repository<DietTemplate>,
  ) {}

  async searchTemplates(
    query: QueryDietTemplatesDto = {},
  ): Promise<PaginatedDietTemplatesResult> {
    const requestedPage = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

    const buildQb = () => {
      const qb = this.templateRepo.createQueryBuilder('t');
      if (query.templateType && query.templateType !== 'all') {
        qb.andWhere('t.templateType = :templateType', {
          templateType: query.templateType,
        });
      }
      if (query.reviewStatus && query.reviewStatus !== 'all') {
        qb.andWhere('t.reviewStatus = :reviewStatus', {
          reviewStatus: query.reviewStatus,
        });
      }
      if (query.q && query.q.trim()) {
        const term = `%${query.q.trim().toLowerCase()}%`;
        qb.andWhere(
          '(LOWER(t.name) LIKE :term OR LOWER(t.templateKey) LIKE :term OR LOWER(t.sourceCitation) LIKE :term)',
          { term },
        );
      }
      return qb;
    };

    const [stats, firstPass] = await Promise.all([
      this.getStats(),
      buildQb()
        .orderBy('t.templateType', 'ASC')
        .addOrderBy('t.reviewStatus', 'ASC')
        .addOrderBy('t.id', 'DESC')
        .skip((requestedPage - 1) * limit)
        .take(limit)
        .getManyAndCount(),
    ]);

    let [items, total] = firstPass;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const clampedPage = Math.min(requestedPage, totalPages);

    if (total > 0 && requestedPage > totalPages) {
      [items, total] = await buildQb()
        .orderBy('t.templateType', 'ASC')
        .addOrderBy('t.reviewStatus', 'ASC')
        .addOrderBy('t.id', 'DESC')
        .skip((clampedPage - 1) * limit)
        .take(limit)
        .getManyAndCount();
    }

    return {
      items,
      total,
      page: clampedPage,
      limit,
      totalPages,
      hasNextPage: clampedPage < totalPages,
      hasPrevPage: clampedPage > 1,
      stats,
    };
  }

  async createTemplate(
    dto: CreateDietTemplateDto,
    creator: { id: number; role: string },
  ): Promise<DietTemplate> {
    const macroSum = Number(dto.proteinPct) + Number(dto.carbsPct) + Number(dto.fatPct);
    if (macroSum !== 100) {
      throw new BadRequestException(
        `Macronutrient percentages must sum to 100% (got ${macroSum}%).`,
      );
    }

    if (dto.templateType === 'recovery') {
      const days = Number(dto.durationDays || 2);
      if (days < 1 || days > 3) {
        throw new BadRequestException(
          'Recovery diet templates must specify a duration between 1 and 3 days.',
        );
      }
    }

    const cleanKey = dto.templateKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');

    const existing = await this.templateRepo.findOne({
      where: { templateKey: cleanKey },
    });
    if (existing) {
      throw new ConflictException(
        `A diet template with key "${cleanKey}" already exists.`,
      );
    }

    const entity = this.templateRepo.create({
      templateKey: cleanKey,
      templateType: dto.templateType,
      name: dto.name.trim(),
      goalType: dto.goalType,
      targetCondition:
        dto.templateType === 'recovery'
          ? (dto.targetCondition || 'general_reset') as any
          : null,
      durationDays:
        dto.templateType === 'recovery'
          ? Number(dto.durationDays || 2)
          : 7,
      description: dto.description.trim(),
      calorieAdjustment: Number(dto.calorieAdjustment),
      proteinPct: Number(dto.proteinPct),
      carbsPct: Number(dto.carbsPct),
      fatPct: Number(dto.fatPct),
      sourceCitation: dto.sourceCitation.trim(),
      // New templates start pending review until an Inspector/Expert or Admin approves them
      reviewStatus: 'pending',
      reviewedByRole: creator.role,
      reviewedByUserId: creator.id,
      reviewedAt: null,
      isActive: true,
    });

    return this.templateRepo.save(entity);
  }

  async reviewTemplate(
    id: number,
    reviewStatus: 'approved' | 'pending',
    reviewer: { id: number; role: string },
  ): Promise<DietTemplate> {
    const template = await this.templateRepo.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException(`Diet template #${id} was not found.`);
    }

    template.reviewStatus = reviewStatus;
    template.reviewedByRole =
      reviewer.role === 'inspector' ? 'nutrition_expert_review' : 'admin_nutrition_review';
    template.reviewedByUserId = reviewer.id;
    template.reviewedAt = new Date().toISOString();

    return this.templateRepo.save(template);
  }

  async toggleTemplateActive(id: number): Promise<DietTemplate> {
    const template = await this.templateRepo.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException(`Diet template #${id} was not found.`);
    }

    template.isActive = !template.isActive;
    return this.templateRepo.save(template);
  }

  private async getStats(): Promise<DietTemplateStats> {
    const [total, approved, pending, recovery, overallWeekly] = await Promise.all([
      this.templateRepo.count(),
      this.templateRepo.count({ where: { reviewStatus: 'approved' } }),
      this.templateRepo.count({ where: { reviewStatus: 'pending' } }),
      this.templateRepo.count({ where: { templateType: 'recovery' } }),
      this.templateRepo.count({ where: { templateType: 'overall_weekly' } }),
    ]);
    return { total, approved, pending, recovery, overallWeekly };
  }
}
