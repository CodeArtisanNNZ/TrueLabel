// Domain events for synchronous cache invalidation and non-blocking side effects
export const DOMAIN_EVENTS = {
  PRODUCT_CHANGED: 'truelabel.product.changed',
  PRODUCT_DELETED: 'truelabel.product.deleted',
  RULES_CHANGED: 'truelabel.rules.changed',
  SCORING_CHANGED: 'truelabel.scoring.changed',
  DOCUMENT_CHANGED: 'truelabel.document.changed',
  REVIEW_CHANGED: 'truelabel.review.changed',
  REPORT_CONFIRMED: 'truelabel.report.confirmed',
  REPORT_CHANGED: 'truelabel.report.changed',
  PREFERENCE_CHANGED: 'truelabel.preference.changed',
  RECALL_CHANGED: 'truelabel.recall.changed',
  HARMFUL_INTAKE_ALERT_CREATED: 'truelabel.intake.harmful_alert',
} as const;

export interface ProductChangedEvent {
  productId: number;
  reason: 'create' | 'update' | 'archive' | 'ban' | 'unban' | 'score_sync';
}

export interface ProductDeletedEvent {
  productId: number;
}

export interface RulesChangedEvent {
  ruleId?: number;
}

export interface ScoringChangedEvent {
  reason: 'weights_updated' | 'recalculate_all';
}

export interface DocumentChangedEvent {
  documentId: number;
  manufacturerId: number;
  status?: string;
}

export interface ReviewChangedEvent {
  productId: number;
}

export interface ReportChangedEvent {
  productId: number;
  reportId?: number;
}

/**
 * Emitted when a food recall or safety advisory is issued or closed (Feature F08).
 * Listeners: AppCacheService (invalidation), FoodScoreService (rescore), and future N2 (retroactive intake scan).
 */
export interface RecallChangedEvent {
  alertId: number;
  referenceCode: string;
  productId: number;
  batchCode?: string | null;
  alertType: 'recall' | 'advisory';
  severity: 'critical' | 'warning' | 'info';
  status: 'open' | 'closed';
  action: 'issued' | 'closed';
  reason: string;
  affectedStartDate?: string | null;
  affectedEndDate?: string | null;
}

export interface PreferenceChangedEvent {
  userId: number;
}

/**
 * Emitted by future Feature N2 (Harmful-Intake Detection) when a logged food triggers an alert.
 * Listeners: RecoveryDietService (N3) triages nutrient overloads vs. urgent medical-help cases.
 */
export interface HarmfulIntakeAlertEvent {
  alertId?: number | string;
  userId: number;
  triggerType:
    | 'nutrient_overload'
    | 'allergen_reaction'
    | 'recall_contamination'
    | 'expired_or_flagged_batch';
  nutrientCondition?:
    | 'sodium_overload'
    | 'sugar_overload'
    | 'saturated_fat_overload'
    | 'calorie_overload'
    | 'general_reset';
  productName?: string;
  summary: string;
}
