-- TrueLabel Feature N3 & DietTemplate Governance Migration (PostgreSQL / Supabase)
-- Adds recovery template metadata columns to diet_templates and recovery plan tracking
-- columns to diet_plans. Safe to re-run (uses IF NOT EXISTS).

BEGIN;

-- 1. Extend diet_templates for N3 recovery metadata & auditable review tracking
ALTER TABLE diet_templates
  ADD COLUMN IF NOT EXISTS "targetCondition" VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS "durationDays" INTEGER NULL,
  ADD COLUMN IF NOT EXISTS "reviewedByUserId" INTEGER NULL,
  ADD COLUMN IF NOT EXISTS "reviewedAt" VARCHAR(40) NULL;

-- Backfill durationDays for existing weekly templates where unset
UPDATE diet_templates
SET "durationDays" = 7
WHERE "templateType" = 'overall_weekly' AND "durationDays" IS NULL;

-- 2. Extend diet_plans for N3 recovery plan provenance, duration & template snapshots
ALTER TABLE diet_plans
  ADD COLUMN IF NOT EXISTS "durationDays" INTEGER NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS "triggerType" VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS "triggerAlertRef" VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS "triggerSummary" TEXT NULL,
  ADD COLUMN IF NOT EXISTS "templateNameSnapshot" VARCHAR(150) NULL,
  ADD COLUMN IF NOT EXISTS "templateCitationSnapshot" VARCHAR(255) NULL;

-- 3. Composite index for paginated consumer weekly vs recovery plan queries
CREATE INDEX IF NOT EXISTS idx_diet_plans_user_type_created
  ON diet_plans ("userId", "planType", "createdAt" DESC);

COMMIT;
