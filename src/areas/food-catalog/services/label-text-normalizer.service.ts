// F24: separate confirmed ingredient declarations, nutrition, and ambiguous text.
import { BadRequestException, Injectable } from '@nestjs/common';
import { IngredientAnalyzerService } from './ingredient-analyzer.service';
import { LabelNutritionNormalizerService } from './label-nutrition-normalizer.service';
import { NormalizedLabel, NutritionBasis } from '../models/label-ocr.types';

const MAX_LABEL_LINES = 250;
const MAX_INGREDIENTS = 60;
const MAX_INGREDIENT_LENGTH = 200;
const INGREDIENT_HEADER = /^ingredients?\b\s*:?\s*(.*)$/i;
const NUTRITION_HEADER = /^(?:nutrition(?:al)?(?:\s+(?:facts|information|values))?|nutrients)\b/i;
const BASIS_HEADER = /^per\s+(?:100\s*(?:g|ml)|serving)\b/i;
const OTHER_HEADER = /^(?:allergen(?:s| information)?|contains|may contain|serving size|servings per|net (?:weight|volume)|storage|directions|manufacturer|made in|best before|expiry)\b/i;
type Section = 'ingredients' | 'nutrition' | 'unknown';

interface LabelSections {
  ingredients: string[];
  nutrition: string[];
  unclassified: string[];
  bases: NutritionBasis[];
}

@Injectable()
export class LabelTextNormalizerService {
  constructor(
    private readonly analyzer: IngredientAnalyzerService,
    private readonly nutrition: LabelNutritionNormalizerService,
  ) {}

  // F24: consume only confirmed text; do not infer missing ingredients or nutrition.
  normalize(text: string): NormalizedLabel {
    if (text.split(/\r\n?|\n/).length > MAX_LABEL_LINES) {
      throw new BadRequestException('The label is too long. Keep only the ingredients and nutrition panel.');
    }
    const sections = this.splitSections(text);
    const ingredients = this.analyzer.splitRawIngredientList(sections.ingredients.join('\n'));
    if (ingredients.length > MAX_INGREDIENTS || ingredients.some(name => name.length > MAX_INGREDIENT_LENGTH)) {
      throw new BadRequestException('The ingredient list is too long or contains ambiguous text. Use separate ingredients with commas.');
    }
    const nutrition = this.nutrition.normalize(sections.nutrition, sections.bases);
    const notes: string[] = [];
    if (!ingredients.length) notes.push('No explicit ingredient list was recognized. Add an Ingredients: heading to analyze it.');
    if (!nutrition.values.length) notes.push('No unambiguous nutrition quantity was recognized.');
    if (nutrition.basis === 'unknown' && nutrition.values.length) notes.push('Serving basis is unknown. Values cannot be compared or scored.');
    if (nutrition.unparsed.length) notes.push('Some nutrition lines are unresolved; correct the text or treat those values as unknown.');
    if (sections.unclassified.length) {
      notes.push('Other label text was not interpreted as ingredients or nutrition.');
      if (sections.unclassified.some(line => /^(?:allergens?|contains|may contain)\b/i.test(line))) {
        notes.push('Separate allergen declarations were not verified by ingredient rules. Read the unresolved lines and the packaging directly.');
      }
      nutrition.unparsed.push(...sections.unclassified);
    }
    return { ingredients, nutrition, notes };
  }

  private splitSections(text: string): LabelSections {
    const sections: LabelSections = { ingredients: [], nutrition: [], unclassified: [], bases: [] };
    let current: Section = 'unknown';
    for (const source of text.split(/\r\n?|\n/)) {
      const line = source.trim().replace(/[ \t]+/g, ' ');
      if (!line) continue;
      const ingredientMatch = INGREDIENT_HEADER.exec(line);
      if (ingredientMatch) {
        current = 'ingredients';
        if (ingredientMatch[1]) sections.ingredients.push(ingredientMatch[1]);
      } else if (NUTRITION_HEADER.test(line) || BASIS_HEADER.test(line)) {
        current = 'nutrition';
        sections.bases.push(...this.nutrition.detectBases(line));
      } else if (OTHER_HEADER.test(line)) {
        current = 'unknown';
        sections.unclassified.push(line);
      } else if (current === 'nutrition' || this.nutrition.isNutrientLine(line)) {
        current = 'nutrition';
        sections.nutrition.push(line);
      } else if (current === 'ingredients') {
        sections.ingredients.push(line);
      } else {
        sections.unclassified.push(line);
      }
    }
    return sections;
  }
}
