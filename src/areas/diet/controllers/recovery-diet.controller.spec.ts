// Feature N3: RecoveryDietController Unit Tests
import { Test, TestingModule } from '@nestjs/testing';
import { RecoveryDietController } from './recovery-diet.controller';
import { RecoveryDietService } from '../services/recovery-diet.service';

describe('RecoveryDietController (Unit Tests - N3)', () => {
  let controller: RecoveryDietController;
  let service: any;

  beforeEach(async () => {
    service = {
      getApprovedRecoveryTemplates: jest.fn().mockResolvedValue([
        { id: 1, name: 'Low-Sodium Reset', sourceCitation: 'WHO' },
      ]),
      getUserRecoveryPlans: jest.fn().mockResolvedValue({
        items: [{ id: 10, triggerType: 'nutrient_overload', durationDays: 2 }],
        total: 1,
        page: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      }),
      generateRecoveryPlan: jest.fn(),
      getRecoveryPlanDetail: jest.fn().mockResolvedValue({
        id: 10,
        userId: 5,
        durationDays: 2,
        items: [
          { id: 1, dayOfWeek: 1, mealSlot: 'breakfast', calories: 400 },
          { id: 2, dayOfWeek: 2, mealSlot: 'lunch', calories: 550 },
        ],
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecoveryDietController],
      providers: [{ provide: RecoveryDietService, useValue: service }],
    }).compile();

    controller = module.get<RecoveryDietController>(RecoveryDietController);
  });

  it('enforces consumer role guard on controller class', () => {
    expect(Reflect.getMetadata('roles', RecoveryDietController)).toEqual(['consumer']);
  });

  it('renders medical-help view instead of redirecting when alert requires medical help', async () => {
    service.generateRecoveryPlan.mockResolvedValue({
      blocked: true,
      requiresMedicalHelp: true,
      evaluation: {
        headline: 'Seek medical help immediately',
        guidanceMessage: 'Allergic reactions cannot be managed with a diet plan.',
        immediateSteps: ['Stop eating immediately.'],
      },
    });
    const req: any = { session: { user: { id: 5, role: 'consumer' } } };
    const res: any = { render: jest.fn(), redirect: jest.fn() };

    await controller.generateRecoveryPlan(
      { triggerType: 'allergen_reaction' },
      req,
      res,
    );

    expect(res.render).toHaveBeenCalledWith(
      'areas/diet/views/medical-help',
      expect.objectContaining({
        triggerLabel: 'Allergic reaction alert',
      }),
    );
    expect(res.redirect).not.toHaveBeenCalled();
  });

  it('redirects to recovery detail page when nutrient recovery plan is generated', async () => {
    service.generateRecoveryPlan.mockResolvedValue({
      blocked: false,
      requiresMedicalHelp: false,
      evaluation: { safeDurationDays: 2 },
      plan: { id: 77, durationDays: 2 },
    });
    const req: any = { session: { user: { id: 5, role: 'consumer' } } };
    const res: any = { render: jest.fn(), redirect: jest.fn() };

    await controller.generateRecoveryPlan(
      { triggerType: 'nutrient_overload', nutrientCondition: 'sodium_overload', durationDays: 2 },
      req,
      res,
    );

    expect(res.redirect).toHaveBeenCalledWith(
      expect.stringContaining('/diet/recovery/77?success='),
    );
  });

  it('groups recovery plan items into 1–3 day buckets on getRecoveryPlanDetail', async () => {
    const req: any = { session: { user: { id: 5, role: 'consumer' } } };
    const vm = await controller.getRecoveryPlanDetail(10, req, '2');

    expect(vm.totalDays).toBe(2);
    expect(vm.activeDay).toBe(2);
    expect(vm.visibleDays).toHaveLength(1);
    expect(vm.visibleDays[0].items[0].slotLabel).toBe('Lunch');
  });

  it('passes query success/error strings containing % without throwing URIError', async () => {
    const req: any = { session: { user: { id: 5, role: 'consumer' } } };
    const vm = await controller.getRecoveryPlanDetail(
      10,
      req,
      '1',
      'Updated meal log. Plan adherence: 25%.',
      'Target outside ±15%.',
    );

    expect(vm.success).toBe('Updated meal log. Plan adherence: 25%.');
    expect(vm.error).toBe('Target outside ±15%.');
  });
});
