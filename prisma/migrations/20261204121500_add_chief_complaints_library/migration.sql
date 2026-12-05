-- CreateTable
CREATE TABLE "ChiefComplaint" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "name" TEXT NOT NULL,
    "urduName" TEXT,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "synonyms" TEXT,
    "language" TEXT NOT NULL DEFAULT 'bilingual',
    "scopeKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChiefComplaint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChiefComplaint_scopeKey_key" ON "ChiefComplaint"("scopeKey");
CREATE INDEX "ChiefComplaint_tenantId_idx" ON "ChiefComplaint"("tenantId");
CREATE INDEX "ChiefComplaint_category_idx" ON "ChiefComplaint"("category");
CREATE INDEX "ChiefComplaint_isActive_idx" ON "ChiefComplaint"("isActive");
CREATE INDEX "ChiefComplaint_name_idx" ON "ChiefComplaint"("name");
