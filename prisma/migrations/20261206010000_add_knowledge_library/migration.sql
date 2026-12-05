-- CreateTable
CREATE TABLE "KnowledgeSource" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT,
    "publisher" TEXT,
    "edition" TEXT,
    "publicationYear" INTEGER,
    "language" TEXT NOT NULL DEFAULT 'English',
    "description" TEXT,
    "category" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "copyrightStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "copyrightDeclared" BOOLEAN NOT NULL DEFAULT false,
    "internalNotes" TEXT,
    "coverImageUrl" TEXT,
    "activeVersionId" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeSourceVersion" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "edition" TEXT,
    "fileHash" TEXT,
    "changeSummary" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "uploadedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "KnowledgeSourceVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeDocument" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "fileDataBase64" TEXT,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "totalPages" INTEGER NOT NULL DEFAULT 0,
    "fileHash" TEXT NOT NULL,
    "extractionStatus" TEXT NOT NULL DEFAULT 'UPLOADED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgePage" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "extractedText" TEXT NOT NULL,
    "ocrStatus" TEXT NOT NULL DEFAULT 'NONE',
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,

    CONSTRAINT "KnowledgePage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeCategory" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "parentId" TEXT,

    CONSTRAINT "KnowledgeCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeEntry" (
    "id" TEXT NOT NULL,
    "entryKey" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "categoryId" TEXT,
    "categoryName" TEXT NOT NULL,
    "subcategory" TEXT,
    "entryType" TEXT NOT NULL DEFAULT 'SYMPTOM_REMEDY',
    "title" TEXT NOT NULL,
    "symptom" TEXT NOT NULL,
    "description" TEXT,
    "originalText" TEXT NOT NULL,
    "sourcePage" INTEGER NOT NULL,
    "verificationStatus" TEXT NOT NULL DEFAULT 'REVIEW_REQUIRED',
    "needsManualReview" BOOLEAN NOT NULL DEFAULT false,
    "reviewNotes" TEXT,
    "duplicateOfEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeRemedy" (
    "id" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,

    CONSTRAINT "KnowledgeRemedy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeEntryRemedy" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "remedyId" TEXT NOT NULL,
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

    CONSTRAINT "KnowledgeEntryRemedy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeImportJob" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "documentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "totalPages" INTEGER NOT NULL DEFAULT 0,
    "processedPages" INTEGER NOT NULL DEFAULT 0,
    "extractedEntries" INTEGER NOT NULL DEFAULT 0,
    "importedEntries" INTEGER NOT NULL DEFAULT 0,
    "failedEntries" INTEGER NOT NULL DEFAULT 0,
    "duplicateEntries" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeAuditLog" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "previousValue" TEXT,
    "newValue" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeSource_slug_key" ON "KnowledgeSource"("slug");
CREATE INDEX "KnowledgeSource_status_idx" ON "KnowledgeSource"("status");
CREATE INDEX "KnowledgeSource_sourceType_idx" ON "KnowledgeSource"("sourceType");
CREATE INDEX "KnowledgeSource_name_idx" ON "KnowledgeSource"("name");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeSourceVersion_sourceId_versionNumber_key" ON "KnowledgeSourceVersion"("sourceId", "versionNumber");
CREATE INDEX "KnowledgeSourceVersion_sourceId_status_idx" ON "KnowledgeSourceVersion"("sourceId", "status");
CREATE INDEX "KnowledgeSourceVersion_fileHash_idx" ON "KnowledgeSourceVersion"("fileHash");

-- CreateIndex
CREATE INDEX "KnowledgeDocument_sourceId_idx" ON "KnowledgeDocument"("sourceId");
CREATE INDEX "KnowledgeDocument_versionId_idx" ON "KnowledgeDocument"("versionId");
CREATE INDEX "KnowledgeDocument_fileHash_idx" ON "KnowledgeDocument"("fileHash");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgePage_documentId_pageNumber_key" ON "KnowledgePage"("documentId", "pageNumber");
CREATE INDEX "KnowledgePage_documentId_verificationStatus_idx" ON "KnowledgePage"("documentId", "verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeCategory_sourceId_slug_key" ON "KnowledgeCategory"("sourceId", "slug");
CREATE INDEX "KnowledgeCategory_sourceId_idx" ON "KnowledgeCategory"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeEntry_entryKey_key" ON "KnowledgeEntry"("entryKey");
CREATE INDEX "KnowledgeEntry_sourceId_versionId_idx" ON "KnowledgeEntry"("sourceId", "versionId");
CREATE INDEX "KnowledgeEntry_verificationStatus_idx" ON "KnowledgeEntry"("verificationStatus");
CREATE INDEX "KnowledgeEntry_symptom_idx" ON "KnowledgeEntry"("symptom");
CREATE INDEX "KnowledgeEntry_categoryName_idx" ON "KnowledgeEntry"("categoryName");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeRemedy_normalizedName_key" ON "KnowledgeRemedy"("normalizedName");

-- CreateIndex
CREATE INDEX "KnowledgeEntryRemedy_entryId_idx" ON "KnowledgeEntryRemedy"("entryId");
CREATE INDEX "KnowledgeEntryRemedy_remedyId_idx" ON "KnowledgeEntryRemedy"("remedyId");
CREATE INDEX "KnowledgeEntryRemedy_potency_idx" ON "KnowledgeEntryRemedy"("potency");

-- CreateIndex
CREATE INDEX "KnowledgeImportJob_sourceId_idx" ON "KnowledgeImportJob"("sourceId");
CREATE INDEX "KnowledgeImportJob_status_idx" ON "KnowledgeImportJob"("status");

-- CreateIndex
CREATE INDEX "KnowledgeAuditLog_sourceId_idx" ON "KnowledgeAuditLog"("sourceId");
CREATE INDEX "KnowledgeAuditLog_timestamp_idx" ON "KnowledgeAuditLog"("timestamp");

-- AddForeignKey
ALTER TABLE "KnowledgeSourceVersion" ADD CONSTRAINT "KnowledgeSourceVersion_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeDocument" ADD CONSTRAINT "KnowledgeDocument_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeDocument" ADD CONSTRAINT "KnowledgeDocument_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "KnowledgeSourceVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgePage" ADD CONSTRAINT "KnowledgePage_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "KnowledgeDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeCategory" ADD CONSTRAINT "KnowledgeCategory_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeEntry" ADD CONSTRAINT "KnowledgeEntry_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeEntry" ADD CONSTRAINT "KnowledgeEntry_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "KnowledgeSourceVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeEntry" ADD CONSTRAINT "KnowledgeEntry_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "KnowledgeCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "KnowledgeEntryRemedy" ADD CONSTRAINT "KnowledgeEntryRemedy_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "KnowledgeEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeEntryRemedy" ADD CONSTRAINT "KnowledgeEntryRemedy_remedyId_fkey" FOREIGN KEY ("remedyId") REFERENCES "KnowledgeRemedy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeImportJob" ADD CONSTRAINT "KnowledgeImportJob_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeImportJob" ADD CONSTRAINT "KnowledgeImportJob_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "KnowledgeSourceVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeImportJob" ADD CONSTRAINT "KnowledgeImportJob_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "KnowledgeDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "KnowledgeAuditLog" ADD CONSTRAINT "KnowledgeAuditLog_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
