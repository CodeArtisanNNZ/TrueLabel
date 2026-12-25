// Feature N3 & N4: AdminDietTemplatesController Unit Tests
import { Test, TestingModule } from '@nestjs/testing';
import { AdminDietTemplatesController } from './admin-diet-templates.controller';
import { DietTemplateService } from '../services/diet-template.service';

describe('AdminDietTemplatesController (Unit Tests)', () => {
  let controller: AdminDietTemplatesController;
  let service: any;

  beforeEach(async () => {
    service = {
      searchTemplates: jest.fn().mockResolvedValue({
        items: [
          {
            id: 1,
            templateKey: 'recovery_sodium_overload',
            templateType: 'recovery',
            name: 'Low-Sodium Reset',
            targetCondition: 'sodium_overload',
            reviewStatus: 'approved',
            isActive: true,
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
        stats: { total: 1, approved: 1, pending: 0, recovery: 1, overallWeekly: 0 },
      }),
      createTemplate: jest.fn().mockResolvedValue({ id: 2, name: 'New Template' }),
      reviewTemplate: jest.fn().mockResolvedValue({ id: 1, name: 'Low-Sodium Reset', reviewStatus: 'approved' }),
      toggleTemplateActive: jest.fn().mockResolvedValue({ id: 1, name: 'Low-Sodium Reset', isActive: false }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminDietTemplatesController],
      providers: [{ provide: DietTemplateService, useValue: service }],
    }).compile();

    controller = module.get<AdminDietTemplatesController>(AdminDietTemplatesController);
  });

  it('allows inspectors to view list and review templates but marks canManageTemplates false', async () => {
    const req: any = { session: { user: { id: 8, role: 'inspector' } } };
    const vm = await controller.listTemplates({}, req);

    expect(vm.canManageTemplates).toBe(false);
    expect(vm.canReviewTemplates).toBe(true);
    expect(vm.templates[0].isRecovery).toBe(true);
    expect(vm.templates[0].conditionLabel).toBe('High sodium');
  });

  it('restricts createTemplate and toggleActive metadata to admin only', () => {
    expect(
      Reflect.getMetadata('roles', AdminDietTemplatesController.prototype.createTemplate),
    ).toEqual(['admin']);
    expect(
      Reflect.getMetadata('roles', AdminDietTemplatesController.prototype.toggleActive),
    ).toEqual(['admin']);
    expect(
      Reflect.getMetadata('roles', AdminDietTemplatesController.prototype.reviewTemplate),
    ).toEqual(['admin', 'inspector']);
  });

  it('redirects with feedback after approving a template', async () => {
    const req: any = { session: { user: { id: 8, role: 'inspector' } } };
    const res: any = { redirect: jest.fn() };

    await controller.reviewTemplate(1, { reviewStatus: 'approved' }, req, res);

    expect(service.reviewTemplate).toHaveBeenCalledWith(1, 'approved', {
      id: 8,
      role: 'inspector',
    });
    expect(res.redirect).toHaveBeenCalledWith(
      expect.stringContaining('/admin/diet-templates?success='),
    );
  });
});
