-- Non-destructive migration: Add subscription, entitlement, and access-control fields to Doctor
-- plus immutable SubscriptionHistory audit table. Preserves all existing clinical & doctor data.

ALTER TABLE "Doctor"
  ADD COLUMN "loginDisabledUntil" TIMESTAMP(3),
  ADD COLUMN "paidFeaturesRestricted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "planCode" TEXT NOT NULL DEFAULT 'FREE',
  ADD COLUMN "planType" TEXT NOT NULL DEFAULT 'FREE',
  ADD COLUMN "subscriptionStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "subscriptionStartAt" TIMESTAMP(3),
  ADD COLUMN "subscriptionExpiryAt" TIMESTAMP(3);

-- Preserve existing suspended doctors' subscriptionStatus visibility
UPDATE "Doctor"
SET "subscriptionStatus" = 'SUSPENDED'
WHERE "accountStatus" = 'suspended' OR "status" = 'SUSPENDED';

CREATE TABLE "SubscriptionHistory" (
  "id" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "previousPlan" TEXT,
  "newPlan" TEXT NOT NULL,
  "previousStatus" TEXT,
  "newStatus" TEXT NOT NULL,
  "previousExpiryAt" TIMESTAMP(3),
  "newExpiryAt" TIMESTAMP(3),
  "reason" TEXT,
  "actorAdminId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SubscriptionHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Doctor_subscriptionStatus_idx" ON "Doctor"("subscriptionStatus");
CREATE INDEX "Doctor_subscriptionExpiryAt_idx" ON "Doctor"("subscriptionExpiryAt");
CREATE INDEX "SubscriptionHistory_doctorId_createdAt_idx" ON "SubscriptionHistory"("doctorId", "createdAt");

ALTER TABLE "SubscriptionHistory"
  ADD CONSTRAINT "SubscriptionHistory_doctorId_fkey"
  FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
