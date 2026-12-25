// Feature N3: Recovery Diet Plan (E2E Integration Test)
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureE2eApp } from './e2e-helper';

describe('Feature N3: Recovery Diet Plan (E2E)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureE2eApp(app);
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('requires login (401) and forbids manufacturer role (403) on /diet/recovery', async () => {
    await request(app.getHttpServer()).get('/diet/recovery').expect(401);

    const mfgAgent = request.agent(app.getHttpServer());
    await mfgAgent.get('/auth/switch-role/manufacturer').expect(302);
    await mfgAgent.get('/diet/recovery').expect(403);
  });

  it('shows urgent "Seek medical help" view for allergen_reaction and recall_contamination without saving a plan', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.get('/auth/switch-role/consumer').expect(302);

    const allergenRes = await agent
      .post('/diet/recovery/generate')
      .send({ triggerType: 'allergen_reaction', triggerSummary: 'Peanut hives' })
      .expect(200);
    expect(allergenRes.text).toContain('Seek medical help immediately');
    expect(allergenRes.text).toContain('No recovery diet plan was created or saved');

    const recallRes = await agent
      .post('/diet/recovery/generate')
      .send({ triggerType: 'recall_contamination', alertRef: 'REC-001' })
      .expect(200);
    expect(recallRes.text).toContain('Seek medical help');
    expect(recallRes.text).toContain('REC-001');
  });

  it('generates a 1–3 day nutrient recovery plan citing its approved template', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.get('/auth/switch-role/consumer').expect(302);

    await agent
      .post('/personal/profile')
      .send({
        age: 27,
        gender: 'male',
        heightCm: 175,
        weightKg: 72,
        activityLevel: 'moderate',
      })
      .expect(302);

    const genRes = await agent
      .post('/diet/recovery/generate')
      .send({
        triggerType: 'nutrient_overload',
        nutrientCondition: 'sodium_overload',
        durationDays: 2,
        alertRef: 'N2-TEST-9',
        triggerSummary: 'Sodium 3.4g exceeded daily ceiling',
      })
      .expect(302);

    const match = /\/diet\/recovery\/(\d+)/.exec(genRes.header.location as string);
    expect(match).not.toBeNull();
    const planId = Number(match![1]);

    const detailRes = await agent.get(`/diet/recovery/${planId}`).expect(200);
    expect(detailRes.text).toContain('Cited recovery template');
    expect(detailRes.text).toContain('Low-Sodium Hydration &amp; Balance Reset');
    expect(detailRes.text).toContain('WHO Sodium Intake Guideline');
    expect(detailRes.text).toContain('N2-TEST-9');
    expect(detailRes.text).toContain('not medical advice');
  });

  it('restricts /admin/diet-templates to admin and inspector roles', async () => {
    const consumerAgent = request.agent(app.getHttpServer());
    await consumerAgent.get('/auth/switch-role/consumer').expect(302);
    await consumerAgent.get('/admin/diet-templates').expect(403);

    const inspectorAgent = request.agent(app.getHttpServer());
    await inspectorAgent.get('/auth/switch-role/inspector').expect(302);
    const listRes = await inspectorAgent.get('/admin/diet-templates').expect(200);
    expect(listRes.text).toContain('Diet templates');
    expect(listRes.text).toContain('Low-Sodium Hydration &amp; Balance Reset');
  });
});
