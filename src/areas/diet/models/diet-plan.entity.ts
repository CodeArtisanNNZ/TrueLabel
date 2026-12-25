// Feature N4: Overall Diet Plan Generator
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { DietGoalType, DietTemplateType } from './diet-template.entity';
import { DietPlanItem } from './diet-plan-item.entity';

export type DietPlanStatus = 'active' | 'archived';
export type DietTriggerType =
  | 'weekly_goal'
  | 'nutrient_overload'
  | 'allergen_reaction'
  | 'recall_contamination'
  | 'expired_or_flagged_batch';

@Entity('diet_plans')
export class DietPlan {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'int', nullable: true })
  templateId: number | null;

  @Column({ type: 'varchar', length: 30, default: 'overall_weekly' })
  planType: DietTemplateType;

  @Column({ type: 'varchar', length: 30, default: 'maintenance' })
  goal: DietGoalType;

  @Column({ type: 'int', default: 7 })
  durationDays?: number;

  @Column({ type: 'varchar', length: 40, nullable: true })
  triggerType?: DietTriggerType | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  triggerAlertRef?: string | null;

  @Column({ type: 'text', nullable: true })
  triggerSummary?: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  templateNameSnapshot?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  templateCitationSnapshot?: string | null;

  @Column({ type: 'int' })
  bmr: number;

  @Column({ type: 'int' })
  tdee: number;

  @Column({ type: 'int' })
  targetCalories: number;

  @Column({ type: 'int' })
  targetProteinGrams: number;

  @Column({ type: 'int' })
  targetCarbsGrams: number;

  @Column({ type: 'int' })
  targetFatGrams: number;

  @Column({ type: 'text' })
  formulaDescription: string;

  @Column({ type: 'varchar', length: 20 })
  startDate: string;

  @Column({ type: 'varchar', length: 20 })
  endDate: string;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: DietPlanStatus;

  @Column({ type: 'float', default: 0 })
  adherencePercentage: number;

  @Column({ type: 'varchar', length: 30, default: 'meal_checkoff' })
  adherenceSource: 'meal_checkoff' | 'intake_log';

  @OneToMany(() => DietPlanItem, (item) => item.dietPlan, { cascade: true })
  items: DietPlanItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
