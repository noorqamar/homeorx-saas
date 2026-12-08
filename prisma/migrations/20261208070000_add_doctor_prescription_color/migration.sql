-- Safe additive migration: doctor-specific prescription background color preference
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "prescriptionColor" TEXT;
