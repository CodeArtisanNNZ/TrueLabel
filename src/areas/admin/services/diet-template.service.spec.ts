// Feature N3 & N4: DietTemplateService Unit Tests
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DietTemplateService } from './diet-template.service';
import { DietTemplate } from '../../diet/models/diet-template.entity';

describe('DietTemplateService (Unit Tests)', () => {
  let service: DietTemplateService;
  let repo: any;

  beforeEach(async () => {
    repo = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 12, ...data })),
      save: jest.fn(async (data) => ({ id: 12, ...data })),
      count: jest.fn().mockResolvedValue(0),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DietTemplateService,
        { provide: getRepositoryToken(DietTemplate), useValue: repo },
      ],
    }).compile();

    service = module.get<DietTemplateService>(DietTemplateService);
  });

  it('rejects new templates when macronutrient percentages do not sum to 100', async () => {
    await expect(
      service.createTemplate(
        {
          templateKey: 'bad_macros',
          templateType: 'recovery',
          name: 'Bad Macro Template',
          goalType: 'maintenance',
          durationDays: 2,
          description: 'Invalid macro split test description.',
          calorieAdjustment: 0,
          proteinPct: 40,
          carbsPct: 40,
          fatPct: 40,
          sourceCitation: 'WHO Test Guideline',
        },
        { id: 1, role: 'admin' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects recovery templates with duration outside 1–3 days', async () => {
    await expect(
      service.createTemplate(
        {
          templateKey: 'too_long_recovery',
          templateType: 'recovery',
          name: 'Too Long Recovery',
          goalType: 'maintenance',
          durationDays: 5,
          description: 'Recovery duration exceeds 3-day proposal rule.',
          calorieAdjustment: 0,
          proteinPct: 30,
          carbsPct: 45,
          fatPct: 25,
          sourceCitation: 'WHO Test Guideline',
        },
        { id: 1, role: 'admin' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate templateKey with ConflictException', async () => {
    repo.findOne.mockResolvedValue({ id: 1, templateKey: 'dup_key' });

    await expect(
      service.createTemplate(
        {
          templateKey: 'dup_key',
          templateType: 'overall_weekly',
          name: 'Duplicate Key Template',
          goalType: 'maintenance',
          description: 'Duplicate template key test case.',
          calorieAdjustment: 0,
          proteinPct: 25,
          carbsPct: 50,
          fatPct: 25,
          sourceCitation: 'WHO Test Guideline',
        },
        { id: 1, role: 'admin' },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('creates new templates in pending review status for auditability', async () => {
    repo.findOne.mockResolvedValue(null);

    const saved = await service.createTemplate(
      {
        templateKey: 'Recovery High Fiber!',
        templateType: 'recovery',
        name: 'High Fiber Recovery',
        goalType: 'maintenance',
        targetCondition: 'sugar_overload',
        durationDays: 2,
        description: 'High fiber reset after sugar overload alert.',
        calorieAdjustment: 0,
        proteinPct: 30,
        carbsPct: 45,
        fatPct: 25,
        sourceCitation: 'WHO Free Sugars Guidance',
      },
      { id: 3, role: 'admin' },
    );

    expect(saved.templateKey).toBe('recovery_high_fiber_');
    expect(saved.reviewStatus).toBe('pending');
    expect(saved.durationDays).toBe(2);
    expect(saved.reviewedByUserId).toBe(3);
  });

  it('records inspector approval role and timestamp on reviewTemplate', async () => {
    repo.findOne.mockResolvedValue({
      id: 9,
      reviewStatus: 'pending',
      reviewedByRole: null,
    });

    const updated = await service.reviewTemplate(9, 'approved', {
      id: 42,
      role: 'inspector',
    });

    expect(updated.reviewStatus).toBe('approved');
    expect(updated.reviewedByRole).toBe('nutrition_expert_review');
    expect(updated.reviewedByUserId).toBe(42);
    expect(updated.reviewedAt).toBeTruthy();
  });

  it('throws NotFoundException when reviewing or toggling a missing template', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(
      service.reviewTemplate(999, 'approved', { id: 1, role: 'admin' }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.toggleTemplateActive(999)).rejects.toThrow(NotFoundException);
  });
});
