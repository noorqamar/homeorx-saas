-- CreateTable
CREATE TABLE "QuickPrescriberEntry" (
    "id" TEXT NOT NULL,
    "entryKey" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL DEFAULT 'QUICK_PRESCRIBER',
    "sourceName" TEXT NOT NULL DEFAULT 'Quick Prescriber',
    "sourcePage" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "symptom" TEXT NOT NULL,
    "symptomDescription" TEXT,
    "originalSourceText" TEXT NOT NULL,
    "generalNotes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickPrescriberEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuickPrescriberRemedy" (
    "id" TEXT NOT NULL,
    "remedyKey" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "remedyName" TEXT NOT NULL,
    "potency" TEXT,
    "combinationGroup" INTEGER NOT NULL DEFAULT 1,
    "relationshipType" TEXT NOT NULL DEFAULT 'single',
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "administrationNotes" TEXT,
    "frequency" TEXT,
    "duration" TEXT,
    "specialInstructions" TEXT,
    "needsManualReview" BOOLEAN NOT NULL DEFAULT false,
    "reviewNotes" TEXT,

    CONSTRAINT "QuickPrescriberRemedy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QuickPrescriberEntry_entryKey_key" ON "QuickPrescriberEntry"("entryKey");

-- CreateIndex
CREATE INDEX "QuickPrescriberEntry_sourceId_idx" ON "QuickPrescriberEntry"("sourceId");

-- CreateIndex
CREATE INDEX "QuickPrescriberEntry_category_idx" ON "QuickPrescriberEntry"("category");

-- CreateIndex
CREATE INDEX "QuickPrescriberEntry_symptom_idx" ON "QuickPrescriberEntry"("symptom");

-- CreateIndex
CREATE INDEX "QuickPrescriberEntry_sourcePage_idx" ON "QuickPrescriberEntry"("sourcePage");

-- CreateIndex
CREATE UNIQUE INDEX "QuickPrescriberRemedy_remedyKey_key" ON "QuickPrescriberRemedy"("remedyKey");

-- CreateIndex
CREATE INDEX "QuickPrescriberRemedy_entryId_idx" ON "QuickPrescriberRemedy"("entryId");

-- CreateIndex
CREATE INDEX "QuickPrescriberRemedy_remedyName_idx" ON "QuickPrescriberRemedy"("remedyName");

-- CreateIndex
CREATE INDEX "QuickPrescriberRemedy_potency_idx" ON "QuickPrescriberRemedy"("potency");

-- AddForeignKey
ALTER TABLE "QuickPrescriberRemedy" ADD CONSTRAINT "QuickPrescriberRemedy_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "QuickPrescriberEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
