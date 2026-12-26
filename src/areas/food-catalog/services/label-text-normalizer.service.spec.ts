import { IngredientAnalyzerService } from './ingredient-analyzer.service';
import { LabelNutritionNormalizerService } from './label-nutrition-normalizer.service';
import { LabelTextNormalizerService } from './label-text-normalizer.service';

describe('F24 label normalization', () => {
  const service = new LabelTextNormalizerService(new IngredientAnalyzerService(), new LabelNutritionNormalizerService());
  it('extracts explicit ingredient list using existing F03 delimiter logic, plus nutrition values', () => {
    const result = service.normalize('INGREDIENTS:  Water, Oat base (Oats, Milk), Sugar; Salt\r\nNUTRITION PER 100 G\nEnergy 350 kcal\nSugar 12g\nSodium 80 mg');
    expect(result.ingredients).toEqual(['Water','Oat base (Oats, Milk)','Sugar','Salt']);
    expect(result.nutrition.basis).toBe('per 100 g');
    expect(result.nutrition.values).toContainEqual({ name: 'Sodium', value: 80, unit: 'mg' });
  });
  it('keeps unstructured words and allergen statements separate from ingredients', () => {
    const result = service.normalize('Brand XYZ\nIngredients: Wheat, milk\nMay contain nuts\nNutrition facts\nEnergy 200 kcal\nSalt 5');
    expect(result.ingredients).toEqual(['Wheat','milk']);
    expect(result.nutrition.basis).toBe('unknown');
    expect(result.nutrition.unparsed).toEqual(['Salt 5','Brand XYZ','May contain nuts']);
    expect(result.notes.join(' ')).toMatch(/unknown/i);
    expect(result.notes.join(' ')).toContain('Separate allergen declarations were not verified');
  });
  it('does not turn arbitrary label text into ingredients', () => {
    expect(service.normalize('Best product\nSugar 5 g').ingredients).toEqual([]);
    expect(service.normalize('My Brand').nutrition.values).toEqual([]);
  });
  it('bounds the number of displayed label lines', () => {
    expect(() => service.normalize('line\n'.repeat(251))).toThrow();
  });
  it('rejects overly long ambiguous ingredients', () => {
    expect(() => service.normalize('Ingredients: ' + 'x'.repeat(201))).toThrow();
  });
});
