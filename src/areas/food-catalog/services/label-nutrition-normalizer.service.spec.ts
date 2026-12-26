import { LabelNutritionNormalizerService } from './label-nutrition-normalizer.service';

describe('F24 nutrition normalization', () => {
  const service = new LabelNutritionNormalizerService();
  it('recognizes explicit bases without converting between them', () => {
    expect(service.detectBases('Nutrition per 100g')).toEqual(['per 100 g']);
    expect(service.detectBases('Per 100 ml / per serving')).toEqual(['per 100 ml','per serving']);
    expect(service.normalize(['Energy 350 kcal', 'Sodium 80 mg','Protein 2.5g'], ['per 100 g'])).toEqual({
      basis: 'per 100 g', values: [{name:'Energy',value:350,unit:'kcal'},{name:'Sodium',value:80,unit:'mg'},{name:'Protein',value:2.5,unit:'g'}], unparsed: [],
    });
  });
  it('leaves ambiguous and missing units, invalid numbers, mixed columns, unsupported nutrient names unknown', () => {
    const ambiguous = ['Sugar 10', 'Sodium 10 kcal', 'Protein -1 g', 'Energy 12,5 kcal', 'Fat 2 g 3 g', 'Not a nutrient 2 g', 'constructor 1 g'];
    expect(service.normalize(ambiguous, []).values).toEqual([]);
    expect(service.normalize(ambiguous, []).unparsed).toEqual(ambiguous);
    expect(service.normalize(['Sugar 2 g'], ['per serving', 'per 100 g'])).toEqual({ basis: 'unknown', values: [], unparsed: ['Sugar 2 g'] });
  });
  it('does not collapse duplicate values, does not default missing nutrients to zero', () => {
    const result = service.normalize(['Sugar 5 g', 'Sugars 7 g', 'Protein 0 g'], ['per serving']);
    expect(result.values).toEqual([{ name: 'Protein', value: 0, unit: 'g' }]);
    expect(result.unparsed).toEqual(expect.arrayContaining(['Sugar 5 g', 'Sugars 7 g']));
  });
});
