-- Safe additive migration: doctor-specific prescription layout preference & historical prescription layout snapshot
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "prescriptionLayout" TEXT;
ALTER TABLE "Prescription" ADD COLUMN IF NOT EXISTS "layoutId" TEXT;
