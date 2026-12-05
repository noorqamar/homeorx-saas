-- CreateTable
CREATE TABLE "AggravatingFactor" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AggravatingFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RelievingFactor" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RelievingFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Investigation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrescriptionAggravatingFactor" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "factorId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PrescriptionAggravatingFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrescriptionRelievingFactor" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "factorId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PrescriptionRelievingFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrescriptionInvestigation" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "investigationId" TEXT,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "notes" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PrescriptionInvestigation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AggravatingFactor_scopeKey_key" ON "AggravatingFactor"("scopeKey");
CREATE INDEX "AggravatingFactor_tenantId_idx" ON "AggravatingFactor"("tenantId");
CREATE INDEX "AggravatingFactor_category_idx" ON "AggravatingFactor"("category");
CREATE INDEX "AggravatingFactor_active_idx" ON "AggravatingFactor"("active");
CREATE INDEX "AggravatingFactor_name_idx" ON "AggravatingFactor"("name");

-- CreateIndex
CREATE UNIQUE INDEX "RelievingFactor_scopeKey_key" ON "RelievingFactor"("scopeKey");
CREATE INDEX "RelievingFactor_tenantId_idx" ON "RelievingFactor"("tenantId");
CREATE INDEX "RelievingFactor_category_idx" ON "RelievingFactor"("category");
CREATE INDEX "RelievingFactor_active_idx" ON "RelievingFactor"("active");
CREATE INDEX "RelievingFactor_name_idx" ON "RelievingFactor"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Investigation_scopeKey_key" ON "Investigation"("scopeKey");
CREATE INDEX "Investigation_tenantId_idx" ON "Investigation"("tenantId");
CREATE INDEX "Investigation_category_idx" ON "Investigation"("category");
CREATE INDEX "Investigation_active_idx" ON "Investigation"("active");
CREATE INDEX "Investigation_name_idx" ON "Investigation"("name");

-- CreateIndex
CREATE INDEX "PrescriptionAggravatingFactor_prescriptionId_idx" ON "PrescriptionAggravatingFactor"("prescriptionId");
CREATE INDEX "PrescriptionAggravatingFactor_factorId_idx" ON "PrescriptionAggravatingFactor"("factorId");

-- CreateIndex
CREATE INDEX "PrescriptionRelievingFactor_prescriptionId_idx" ON "PrescriptionRelievingFactor"("prescriptionId");
CREATE INDEX "PrescriptionRelievingFactor_factorId_idx" ON "PrescriptionRelievingFactor"("factorId");

-- CreateIndex
CREATE INDEX "PrescriptionInvestigation_prescriptionId_idx" ON "PrescriptionInvestigation"("prescriptionId");
CREATE INDEX "PrescriptionInvestigation_investigationId_idx" ON "PrescriptionInvestigation"("investigationId");

-- AddForeignKey
ALTER TABLE "PrescriptionAggravatingFactor" ADD CONSTRAINT "PrescriptionAggravatingFactor_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrescriptionAggravatingFactor" ADD CONSTRAINT "PrescriptionAggravatingFactor_factorId_fkey" FOREIGN KEY ("factorId") REFERENCES "AggravatingFactor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrescriptionRelievingFactor" ADD CONSTRAINT "PrescriptionRelievingFactor_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrescriptionRelievingFactor" ADD CONSTRAINT "PrescriptionRelievingFactor_factorId_fkey" FOREIGN KEY ("factorId") REFERENCES "RelievingFactor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrescriptionInvestigation" ADD CONSTRAINT "PrescriptionInvestigation_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrescriptionInvestigation" ADD CONSTRAINT "PrescriptionInvestigation_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
