// F24: real HTTP MVC boundary, seeded F03, and optional local Tesseract integration.
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'path';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { CsrfGuard } from '../src/common/guards/csrf.guard';
import { FoodProduct } from '../src/areas/food-catalog/models/food-product.entity';
import { Ingredient } from '../src/areas/food-catalog/models/ingredient.entity';
import { NutritionFact } from '../src/areas/food-catalog/models/nutrition-fact.entity';
import { FoodProductVersion } from '../src/areas/food-catalog/models/food-product-version.entity';
import { FoodScoreSnapshot } from '../src/areas/food-catalog/models/food-score-snapshot.entity';
import { OCR_CONFIG, OcrConfig } from '../src/areas/food-catalog/models/ocr-config';
import { configureE2eApp } from './e2e-helper';

const realService = process.env.OCR_E2E_URL;
const fixture = (name: string) => join(__dirname, '../ocr-service/tests/fixtures', name);
const route = '/catalog/label-ocr';
const tokenFrom = (html: string, key: string) => new RegExp('name="' + key + '" value="([^"]+)"').exec(html)?.[1];
const realTest = realService ? it : it.skip;

describe('F24 Food-label OCR', () => {
  let app: INestApplication;
  let database: DataSource;
  let configuration: OcrConfig;
  let beforeCounts: number[];
  async function catalogCounts() {
    return Promise.all([FoodProduct, Ingredient, NutritionFact, FoodProductVersion, FoodScoreSnapshot]
      .map(entity => database.getRepository(entity).count()));
  }

  beforeAll(async () => {
    // Never require external infrastructure for the manual and authorization tests.
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureE2eApp(app);
    app.useGlobalGuards(new CsrfGuard());
    await app.init();
    database = app.get(DataSource);
    configuration = app.get<OcrConfig>(OCR_CONFIG);
    if (realService) {
      configuration.enabled = true;
      configuration.endpoint = new URL('/ocr', realService);
      configuration.serviceToken = process.env.OCR_E2E_TOKEN || '';
    } else {
      configuration.enabled = false;
    }
    beforeCounts = await catalogCounts();
  }, 30000);

  afterAll(async () => {
    if (app) {
      expect(await catalogCounts()).toEqual(beforeCounts);
      await app.close();
    }
  });

  async function login(role = 'consumer') {
    const agent = request.agent(app.getHttpServer());
    await agent.get('/auth/switch-role/' + role).expect(302);
    const screen = await agent.get(route).expect(200);
    const csrf = tokenFrom(screen.text, '_csrf');
    const reviewToken = tokenFrom(screen.text, 'reviewToken');
    expect(csrf).toBeTruthy();
    expect(reviewToken).toBeTruthy();
    return { agent, csrf, reviewToken, screen };
  }

  function analyze(session: Awaited<ReturnType<typeof login>>, text: string, reviewToken = session.reviewToken) {
    return session.agent.post(route + '/confirm').type('form')
      .send({ _csrf: session.csrf, reviewToken, confirmed: 'yes', text });
  }

  function upload(session: Awaited<ReturnType<typeof login>>, name: string) {
    return session.agent.post(route + '/extract').set('Accept', 'application/json')
      .set('X-CSRF-Token', session.csrf).attach('image', fixture(name), 'label.png');
  }

  realTest('takes a real photo fixture through Tesseract, human correction, and seeded F03 analysis', async () => {
    const consumer = await login();
    expect(consumer.screen.text).toContain('Extract text');
    expect(consumer.screen.headers['cache-control']).toContain('no-store');
    const ocr = await upload(consumer, 'synthetic_food_label.png').expect(200);
    expect(ocr.body.status).toBe('ready');
    expect(ocr.body.text.toLowerCase()).toContain('wheat');
    expect(ocr.body.text.toLowerCase()).toContain('milk');
    expect(ocr.body.confidence).toBeGreaterThanOrEqual(75);
    expect(ocr.body).not.toHaveProperty('analysis');
    const corrected = 'Ingredients: Wheat, Milk, Water\nNutrition per 100 g\nEnergy 350 kcal\nSodium 80 mg\nSugars 12 g';
    const result = await analyze(consumer, corrected, ocr.body.reviewToken).expect(200);
    expect(result.text).toContain('Your label analysis');
    expect(result.text).toContain('Wheat, Milk, Water');
    expect(result.text).toContain('Allergen identified');
    expect(result.text).toContain('80 mg');
    expect(result.text).toContain('per 100 g');
    expect(result.text).not.toContain('official TrueLabel Food Quality Score:');
    console.info('F24 actual Tesseract clean fixture confidence:', ocr.body.confidence);
  });

  realTest('low confidence actual blurred image remains editable and explicitly confirmed', async () => {
    const consumer = await login();
    const ocr = await upload(consumer, 'synthetic_food_label_blurred.png').expect(200);
    expect(ocr.body.status).toBe('low-confidence');
    expect(ocr.body.confidence).toBeLessThan(75);
    const corrected = await analyze(consumer, 'Ingredients: Milk\nNutrition per serving\nProtein 3 g', ocr.body.reviewToken).expect(200);
    expect(corrected.text).toContain('per serving');
    expect(corrected.text).toContain('3 g');
    console.info('F24 actual Tesseract blurred fixture confidence:', ocr.body.confidence);
  });

  it('service failure offers usable manual entry for manufacturer', async () => {
    const original = { ...configuration };
    Object.assign(configuration, { enabled: true, endpoint: new URL('http://127.0.0.1:1/ocr'), serviceToken: 'test-only' });
    try {
      const manufacturer = await login('manufacturer');
      const ocr = await upload(manufacturer, 'synthetic_food_label.png').expect(200);
      expect(ocr.body).toMatchObject({ status:'manual', text:'', confidence:null });
      expect((await analyze(manufacturer, 'Ingredients: Milk', manufacturer.reviewToken).expect(200)).text).toContain('Milk');
    } finally {
      Object.assign(configuration, original);
    }
  });

  it('rejects spoofed content, unexpected and multiple files, and no file', async () => {
    const manufacturer = await login('manufacturer');
    const post = () => manufacturer.agent.post(route + '/extract').set('Accept','application/json').set('X-CSRF-Token',manufacturer.csrf);
    await post().attach('image', Buffer.from('not a png'), 'bad.png').expect(415);
    await post().attach('unexpected', fixture('synthetic_food_label.png'), 'bad.png').expect(400);
    await post().attach('image', fixture('synthetic_food_label.png'), 'one.png').attach('image', fixture('synthetic_food_label.png'), 'two.png').expect(400);
    await post().expect(400);
  });

  it('rejects anonymous, inspector, and missing-CSRF requests', async () => {
    const anon = request.agent(app.getHttpServer());
    await anon.get(route).expect(401);
    const signIn = await anon.get('/auth/login').expect(200);
    const csrf = tokenFrom(signIn.text, '_csrf');
    await anon.post(route + '/extract').set('X-CSRF-Token', csrf)
      .attach('image', fixture('synthetic_food_label.png'), 'label.png').expect(401);
    const inspector = request.agent(app.getHttpServer());
    await inspector.get('/auth/switch-role/inspector').expect(302);
    await inspector.get(route).expect(403);
    const consumer = await login();
    await consumer.agent.post(route + '/extract').attach('image', fixture('synthetic_food_label.png'), 'label.png').expect(403);
  });

  it('rejects missing explicit confirmation, wrong/cross-session review tokens, and catalog mutation fields', async () => {
    const consumer = await login();
    const other = await login();
    const post = (body: object) => consumer.agent.post(route + '/confirm').type('form').send({ _csrf: consumer.csrf, text:'Ingredients: Milk', ...body });
    await post({ reviewToken: consumer.reviewToken }).expect(400);
    await post({ reviewToken: other.reviewToken, confirmed:'yes' }).expect(403);
    await post({ reviewToken: consumer.reviewToken, confirmed:'yes', productId:1 }).expect(400);
  });

  it('manual entry is available when OCR is disabled and output is escaped as text', async () => {
    const before = configuration.enabled;
    configuration.enabled = false;
    try {
      const consumer = await login();
      expect(consumer.screen.text).toContain('Photo extraction is not enabled.');
      const result = await analyze(consumer, 'Ingredients: &lt;synthetic&gt;, <script>alert(1)</script>\nNutrition per 100 ml\nSodium 10 mg').expect(200);
      expect(result.text).not.toContain('<script>alert(1)</script>');
      expect(result.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(result.text).toContain('10 mg');
    } finally {
      configuration.enabled = before;
    }
  });

  it('keeps the existing barcode lookup and scanner available', async () => {
    await request(app.getHttpServer()).get('/catalog/scan').expect(200);
    const response = await request(app.getHttpServer()).get('/catalog/barcode/7394376311482').expect(302);
    expect(response.headers.location).toContain('/catalog/product/');
  });
});
