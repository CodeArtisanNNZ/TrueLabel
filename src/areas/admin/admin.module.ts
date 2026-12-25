import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FoodRule } from './models/food-rule.entity';
import { DietTemplate } from '../diet/models/diet-template.entity';
import { RuleManagementService } from './services/rule-management.service';
import { DietTemplateService } from './services/diet-template.service';
import { AdminRulesController } from './controllers/admin-rules.controller';
import { AdminScoringController } from './controllers/admin-scoring.controller';
import { AdminDietTemplatesController } from './controllers/admin-diet-templates.controller';
import { FoodCatalogModule } from '../food-catalog/food-catalog.module';

@Module({
  imports: [TypeOrmModule.forFeature([FoodRule, DietTemplate]), FoodCatalogModule],
  controllers: [AdminRulesController, AdminScoringController, AdminDietTemplatesController],
  providers: [RuleManagementService, DietTemplateService],
  exports: [RuleManagementService, DietTemplateService],
})
export class AdminModule {}
