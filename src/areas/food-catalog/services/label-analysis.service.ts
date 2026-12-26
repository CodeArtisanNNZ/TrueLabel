// F24: read-only adapter into the existing F03 ingredient analysis domain.
import { Injectable, Logger } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { IngredientAnalyzerService } from './ingredient-analyzer.service';
import { LabelTextNormalizerService } from './label-text-normalizer.service';
import { LabelAnalysis } from '../models/label-ocr.types';

@Injectable()
export class LabelAnalysisService {
  private readonly logger = new Logger(LabelAnalysisService.name);

  constructor(
    private readonly normalizer: LabelTextNormalizerService,
    private readonly catalog: CatalogService,
    private readonly analyzer: IngredientAnalyzerService,
  ) {}

  // F24: normalize and evaluate against active rules; never persist a product or compute F04 score.
  async analyze(confirmedText: string): Promise<LabelAnalysis> {
    const label = this.normalizer.normalize(confirmedText);
    const notes = [...label.notes,
      'Only the confirmed label text was analyzed. No product category, manufacturer, recall or certification was verified.',
      'Missing or unmatched information is unknown. This is not a safety guarantee or medical advice.',
      'Nutrition is reported exactly as declared; no official TrueLabel Food Quality Score is generated or saved.',
    ];
    if (!label.ingredients.length) return { ...label, notes, warnings: [] };
    try {
      const rules = await this.catalog.getActiveRules();
      if (!rules.length) notes.push('The active food rule base is empty; ingredients remain unclassified.');
      const analyzed = this.analyzer.analyzeDeclaredIngredients(label.ingredients.map(name => ({ name })), rules);
      const warnings = analyzed.map(item => ({
        ingredient: item.name,
        ruleType: item.isAllergen ? 'Allergen' : item.additiveCode ? 'Additive' : 'Ingredient',
        severity: item.analysisStatus === 'unknown' ? 'Unknown' : item.hazardLevel,
        name: item.matchedRuleNames.join(', ') || 'Unclassified',
        explanation: item.explanation,
        source: item.ruleSource || 'No matched food rule',
      }));
      return { ...label, notes, warnings };
    } catch {
      this.logger.warn('F24 active rule evaluation unavailable; label text omitted from log.');
      return { ...label, notes: [...notes, 'Ingredient rule analysis is unavailable. Do not interpret this as no warnings.'], warnings: [] };
    }
  }
}
