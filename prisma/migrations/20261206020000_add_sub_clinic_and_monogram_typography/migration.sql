-- Add Sub Clinic Name (Second Title), Sub Title Typography, Tagline Typography, and Monogram Size to Tenant
ALTER TABLE "Tenant"
  ADD COLUMN IF NOT EXISTS "subClinicName" TEXT,
  ADD COLUMN IF NOT EXISTS "subClinicNameFontSize" INTEGER NOT NULL DEFAULT 14,
  ADD COLUMN IF NOT EXISTS "subClinicNameFontStyle" TEXT NOT NULL DEFAULT 'serif',
  ADD COLUMN IF NOT EXISTS "taglineFontSize" INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS "taglineFontStyle" TEXT NOT NULL DEFAULT 'serif',
  ADD COLUMN IF NOT EXISTS "monogramSize" INTEGER NOT NULL DEFAULT 122;
