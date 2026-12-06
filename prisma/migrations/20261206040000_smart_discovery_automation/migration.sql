-- Smart Discovery Review Automation: workflowStatus, translation provenance & confidence, match confidence
ALTER TABLE "ChiefComplaintCandidate"
  ADD COLUMN IF NOT EXISTS "matchConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "autoMatchedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "translationSource" TEXT,
  ADD COLUMN IF NOT EXISTS "translationConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "translationStatus" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "workflowStatus" TEXT NOT NULL DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS "reviewReason" TEXT;

CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_workflowStatus_idx"
  ON "ChiefComplaintCandidate"("workflowStatus");

CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_translationStatus_idx"
  ON "ChiefComplaintCandidate"("translationStatus");

-- Safe backfill for existing discovery candidates without altering master or origin records
UPDATE "ChiefComplaintCandidate"
SET
  "workflowStatus" = CASE
    WHEN "reviewStatus" = 'APPROVED' THEN 'ADDED'
    WHEN "reviewStatus" = 'MERGED' THEN 'AUTO_MATCHED'
    WHEN "reviewStatus" = 'REJECTED' THEN 'ARCHIVED_REJECTED'
    WHEN "matchStatus" IN ('EXACT_EXISTING', 'ALIAS_EXISTING') THEN 'AUTO_MATCHED'
    WHEN "needsUrduReview" = true OR "matchStatus" IN ('SIMILAR_EXISTING', 'NEEDS_MANUAL_REVIEW') THEN 'NEEDS_REVIEW'
    ELSE 'NEW'
  END,
  "translationStatus" = CASE
    WHEN "reviewStatus" = 'APPROVED' THEN 'APPROVED'
    WHEN "proposedUrduName" IS NOT NULL AND length(trim("proposedUrduName")) > 0 THEN 'AUTO_GENERATED'
    ELSE 'NEEDS_REVIEW'
  END;
