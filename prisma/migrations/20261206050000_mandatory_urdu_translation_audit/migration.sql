-- Stage 7: Translation auditability metadata (non-destructive)
ALTER TABLE "ChiefComplaintCandidate"
  ADD COLUMN IF NOT EXISTS "translationMethod" TEXT,
  ADD COLUMN IF NOT EXISTS "lastTranslatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "isManuallyEdited" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isManuallyVerified" BOOLEAN NOT NULL DEFAULT false;
