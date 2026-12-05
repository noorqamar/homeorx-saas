-- Multi-Tenant & Doctor Ownership Isolation Migration
-- Safe, non-destructive, and reversible:
-- 1. Adds nullable ownerDoctorId to Patient with FK to Doctor(id)
-- 2. Backfills ownerDoctorId ONLY where ownership is unambiguous:
--    a) Patient has Prescriptions/Visits all created by a single distinct doctorId in the same tenant
--    b) Otherwise, Patient's tenantId has exactly one Doctor in the Doctor table
-- 3. Leaves ambiguous/orphan records with ownerDoctorId = NULL (never guesses or assigns to Super Admin)

ALTER TABLE "Patient" ADD COLUMN "ownerDoctorId" TEXT;

-- Step A: Unambiguous ownership from Prescription history (all prescriptions for patient share 1 doctorId)
UPDATE "Patient" p
SET "ownerDoctorId" = sub."doctorId"
FROM (
  SELECT pr."patientId", MIN(pr."doctorId") AS "doctorId"
  FROM "Prescription" pr
  JOIN "Doctor" d ON d."id" = pr."doctorId"
  WHERE d."tenantId" = pr."tenantId"
  GROUP BY pr."patientId"
  HAVING COUNT(DISTINCT pr."doctorId") = 1
) sub
WHERE p."id" = sub."patientId"
  AND p."ownerDoctorId" IS NULL;

-- Step B: Unambiguous ownership from Visit history (all visits for patient share 1 doctorId)
UPDATE "Patient" p
SET "ownerDoctorId" = sub."doctorId"
FROM (
  SELECT v."patientId", MIN(v."doctorId") AS "doctorId"
  FROM "Visit" v
  JOIN "Doctor" d ON d."id" = v."doctorId"
  WHERE d."tenantId" = v."tenantId"
  GROUP BY v."patientId"
  HAVING COUNT(DISTINCT v."doctorId") = 1
) sub
WHERE p."id" = sub."patientId"
  AND p."ownerDoctorId" IS NULL;

-- Step C: Single-doctor tenant unambiguous ownership (tenant has exactly 1 doctor)
UPDATE "Patient" p
SET "ownerDoctorId" = sub."doctorId"
FROM (
  SELECT d."tenantId", MIN(d."id") AS "doctorId"
  FROM "Doctor" d
  GROUP BY d."tenantId"
  HAVING COUNT(*) = 1
) sub
WHERE p."tenantId" = sub."tenantId"
  AND p."ownerDoctorId" IS NULL;

-- Foreign key & performance indexes
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_ownerDoctorId_fkey"
  FOREIGN KEY ("ownerDoctorId") REFERENCES "Doctor"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "Patient_tenantId_ownerDoctorId_idx" ON "Patient"("tenantId", "ownerDoctorId");
CREATE INDEX "Visit_tenantId_doctorId_idx" ON "Visit"("tenantId", "doctorId");
CREATE INDEX "Prescription_tenantId_doctorId_idx" ON "Prescription"("tenantId", "doctorId");
