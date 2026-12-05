-- Non-destructive migration: Add editable Clinic Name and Doctor Name header typography settings to Tenant

ALTER TABLE "Tenant"
  ADD COLUMN "clinicNameFontSize" INTEGER NOT NULL DEFAULT 19,
  ADD COLUMN "clinicNameFontStyle" TEXT NOT NULL DEFAULT 'serif',
  ADD COLUMN "doctorNameFontSize" INTEGER NOT NULL DEFAULT 26,
  ADD COLUMN "doctorNameFontStyle" TEXT NOT NULL DEFAULT 'serif';
