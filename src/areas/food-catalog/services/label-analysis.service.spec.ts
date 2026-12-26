import { FoodRule } from '../../admin/models/food-rule.entity';
import { CatalogService } from './catalog.service';
import { IngredientAnalyzerService } from './ingredient-analyzer.service';
import { LabelNutritionNormalizerService } from './label-nutrition-normalizer.service';
import { LabelTextNormalizerService } from './label-text-normalizer.service';
import { LabelAnalysisService } from './label-analysis.service';

describe('F24 label analysis', () => {
  const analyzer = new IngredientAnalyzerService();
  const rule = Object.assign(new FoodRule(), { id: 1, name:'Milk allergen', pattern:'milk', ruleType:'allergen', allergenType:'milk', hazardLevel:'warning', source:'Synthetic test source', isActive:true, explanation:'Contains milk.' });
  const catalog = { getActiveRules: jest.fn(), create: jest.fn(), update: jest.fn() };
  const service = new LabelAnalysisService(new LabelTextNormalizerService(analyzer, new LabelNutritionNormalizerService()), catalog as unknown as CatalogService, analyzer);
  beforeEach(() => jest.clearAllMocks());
  it('reuses the actual F03 algorithm and never writes catalog records or generates a score', async () => {
    catalog.getActiveRules.mockResolvedValue([rule]);
    const result = await service.analyze('Ingredients: milk, unknown xyz\nNutrition per 100 ml\nEnergy 4 kcal');
    expect(result.warnings).toEqual(expect.arrayContaining([expect.objectContaining({ingredient:'milk',ruleType:'Allergen',severity:'warning'}),expect.objectContaining({ingredient:'unknown xyz',severity:'Unknown'})]));
    expect(result).not.toHaveProperty('score');
    expect(catalog.create).not.toHaveBeenCalled();
    expect(catalog.update).not.toHaveBeenCalled();
  });
  it('returns unavailable guidance, not reassurance, if active rules cannot load', async () => {
    catalog.getActiveRules.mockRejectedValue(new Error('internal'));
    const result = await service.analyze('Ingredients: milk');
    expect(result.notes.join(' ')).toContain('unavailable');
    expect(result.warnings).toEqual([]);
  });
});
