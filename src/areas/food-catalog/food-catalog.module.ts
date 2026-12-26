import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FoodProduct } from './models/food-product.entity';
import { Ingredient } from './models/ingredient.entity';
import { NutritionFact } from './models/nutrition-fact.entity';
import { ScoringConfig } from './models/scoring-config.entity';
import { FoodScoreSnapshot } from './models/food-score-snapshot.entity';
import { FoodProductVersion } from './models/food-product-version.entity';
import { FoodRule } from '../admin/models/food-rule.entity';
import { FoodSafetyDocument } from '../food-safety/models/food-safety-document.entity';
import { ManufacturerLicence } from '../food-safety/models/manufacturer-licence.entity';
import { FoodAlert } from '../food-safety/models/food-alert.entity';
import { FoodReview } from '../community/models/food-review.entity';
import { FoodReport } from '../community/models/food-report.entity';
import { CatalogService } from './services/catalog.service';
import { IngredientAnalyzerService } from './services/ingredient-analyzer.service';
import { FoodScoreService } from './services/food-score.service';
import { ProductVersionService } from './services/product-version.service';
import { FoodComparisonEngine } from './services/food-comparison.engine';
import { FoodComparisonService } from './services/food-comparison.service';
import { FoodComparisonController } from './controllers/food-comparison.controller';
import { FoodCatalogController } from './controllers/food-catalog.controller';
import { OCR_CONFIG, readOcrConfig } from './models/ocr-config';
import { LabelOcrController } from './controllers/label-ocr.controller';
import { LabelOcrService } from './services/label-ocr.service';
import { LabelImageValidationService } from './services/label-image-validation.service';
import { OcrClientService } from './services/ocr-client.service';
import { OcrConfidencePolicyService } from './services/ocr-confidence-policy.service';
import { LabelReviewConfirmationService } from './services/label-review-confirmation.service';
import { LabelTextNormalizerService } from './services/label-text-normalizer.service';
import { LabelNutritionNormalizerService } from './services/label-nutrition-normalizer.service';
import { LabelAnalysisService } from './services/label-analysis.service';
import { OcrRateLimitService } from './services/ocr-rate-limit.service';
import { LabelOcrProcessingInterceptor } from './interceptors/label-ocr-processing.interceptor';

import { PersonalFoodModule } from '../personal-food/personal-food.module';
import { FoodSafetyModule } from '../food-safety/food-safety.module';
import { CommunityModule } from '../community/community.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FoodProduct,
      Ingredient,
      NutritionFact,
      ScoringConfig,
      FoodScoreSnapshot,
      FoodProductVersion,
      FoodRule,
      FoodSafetyDocument,
      ManufacturerLicence,
      FoodAlert,
      FoodReview,
      FoodReport,
    ]),
    PersonalFoodModule,
    FoodSafetyModule,
    CommunityModule,
  ],
  controllers: [FoodComparisonController, FoodCatalogController, LabelOcrController],
  providers: [
    { provide: OCR_CONFIG, useFactory: readOcrConfig },
    LabelOcrService,
    LabelImageValidationService,
    OcrClientService,
    OcrConfidencePolicyService,
    LabelReviewConfirmationService,
    LabelTextNormalizerService,
    LabelNutritionNormalizerService,
    LabelAnalysisService,
    OcrRateLimitService,
    LabelOcrProcessingInterceptor,
    CatalogService,
    IngredientAnalyzerService,
    FoodScoreService,
    ProductVersionService,
    FoodComparisonEngine,
    FoodComparisonService,
  ],
  exports: [
    CatalogService,
    IngredientAnalyzerService,
    FoodScoreService,
    ProductVersionService,
    FoodComparisonEngine,
    FoodComparisonService,
  ],
})
export class FoodCatalogModule {}
