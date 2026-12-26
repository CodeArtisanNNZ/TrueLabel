// F24: parse explicitly labelled nutrition quantities without guessing units or basis.
import { Injectable } from '@nestjs/common';
import { LabelNutritionValue, NormalizedLabel, NutritionBasis } from '../models/label-ocr.types';

// Canonical core names follow the existing F01 nutrition DTO/form conventions.
const NUTRIENTS: Record<string, { name: string; kind: 'energy' | 'mass' }> = {
  energy: { name: 'Energy', kind: 'energy' }, calories: { name: 'Energy', kind: 'energy' },
  fat: { name: 'Fat', kind: 'mass' }, 'total fat': { name: 'Fat', kind: 'mass' },
  'saturated fat': { name: 'Saturated Fat', kind: 'mass' },
  carbohydrates: { name: 'Carbohydrates', kind: 'mass' }, carbohydrate: { name: 'Carbohydrates', kind: 'mass' },
  'total carbohydrate': { name: 'Carbohydrates', kind: 'mass' },
  sugars: { name: 'Sugars', kind: 'mass' }, sugar: { name: 'Sugars', kind: 'mass' },
  'total sugars': { name: 'Sugars', kind: 'mass' },
  'added sugars': { name: 'Added Sugars', kind: 'mass' },
  fiber: { name: 'Fiber', kind: 'mass' }, fibre: { name: 'Fiber', kind: 'mass' },
  'dietary fiber': { name: 'Fiber', kind: 'mass' }, 'dietary fibre': { name: 'Fiber', kind: 'mass' },
  protein: { name: 'Protein', kind: 'mass' }, salt: { name: 'Salt', kind: 'mass' },
  sodium: { name: 'Sodium', kind: 'mass' }, cholesterol: { name: 'Cholesterol', kind: 'mass' },
  'trans fat': { name: 'Trans Fat', kind: 'mass' },
};
const ROW = /^([a-z][a-z ]{0,40}?)\s*(?::\s*|\s+)(\d+(?:\.\d+)?)\s*(kcal|kj|g|mg|mcg|μg|µg)\s*$/i;

@Injectable()
export class LabelNutritionNormalizerService {
  // F24: convert only explicit, single-basis rows. Multiple columns need correction.
  normalize(lines: string[], declaredBases: NutritionBasis[]): NormalizedLabel['nutrition'] {
    const bases = new Set(declaredBases.filter(basis => basis !== 'unknown'));
    const basis = bases.size === 1 ? [...bases][0] : 'unknown';
    if (bases.size > 1) return { basis, values: [], unparsed: lines };
    const unique = new Map<string, { value: LabelNutritionValue; source: string }>();
    const duplicates = new Set<string>();
    const unparsed: string[] = [];
    for (const line of lines) {
      const parsed = this.parseRow(line);
      if (!parsed) {
        unparsed.push(line);
        continue;
      }
      const key = parsed.name;
      if (unique.has(key) || duplicates.has(key)) {
        const first = unique.get(key);
        if (first) unparsed.push(first.source);
        unique.delete(key);
        duplicates.add(key);
        unparsed.push(line);
        continue;
      }
      unique.set(key, { value: parsed, source: line });
    }
    // A duplicate nutrient may represent multiple columns, different units, or a typo.
    // Never choose one arbitrarily: require correction.
    for (const name of duplicates) unparsed.push(name + ': conflicting or repeated values; check the label.');
    return { basis, values: [...unique.values()].map(entry => entry.value), unparsed };
  }

  // F24: identify only explicitly printed denominator/serving declarations.
  detectBases(line: string): NutritionBasis[] {
    const values: NutritionBasis[] = [];
    if (/\bper\s*100\s*g\b/i.test(line)) values.push('per 100 g');
    if (/\bper\s*100\s*ml\b/i.test(line)) values.push('per 100 ml');
    if (/\bper\s+serving\b/i.test(line)) values.push('per serving');
    return values;
  }

  isNutrientLine(line: string): boolean {
    const name = /^[a-z][a-z ]*/i.exec(line)?.[0]?.trim().toLowerCase();
    return Boolean(name && Object.prototype.hasOwnProperty.call(NUTRIENTS, name));
  }

  private parseRow(line: string): LabelNutritionValue | null {
    const match = ROW.exec(line);
    if (!match) return null;
    const name = match[1].trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(NUTRIENTS, name)) return null;
    const spec = NUTRIENTS[name];
    const value = Number(match[2]);
    const rawUnit = match[3].toLowerCase();
    if (!spec || !Number.isFinite(value) || value < 0) return null;
    const unit = rawUnit === 'kj' ? 'kJ' : /^(μg|µg)$/.test(rawUnit) ? 'mcg' : rawUnit;
    const expectedUnits = spec.kind === 'energy' ? ['kcal', 'kJ'] : ['g', 'mg', 'mcg'];
    return expectedUnits.includes(unit) ? { name: spec.name, value, unit } : null;
  }
}
