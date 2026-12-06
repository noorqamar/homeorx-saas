-- Additive Chief Complaint Discovery & Bilingual Master Library Migration
ALTER TABLE "ChiefComplaint"
  ADD COLUMN IF NOT EXISTS "subcategory" TEXT,
  ADD COLUMN IF NOT EXISTS "urduAliases" TEXT,
  ADD COLUMN IF NOT EXISTS "transliteration" TEXT,
  ADD COLUMN IF NOT EXISTS "normalizedSearchTerms" TEXT;

CREATE INDEX IF NOT EXISTS "ChiefComplaint_urduName_idx" ON "ChiefComplaint"("urduName");

CREATE TABLE IF NOT EXISTS "ChiefComplaintCandidate" (
  "id" TEXT NOT NULL,
  "candidateKey" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "sourceVersionId" TEXT,
  "documentId" TEXT,
  "pageNumber" INTEGER,
  "knowledgeEntryId" TEXT,
  "quickPrescriberEntryId" TEXT,
  "originalText" TEXT NOT NULL,
  "extractedCategory" TEXT,
  "extractedSubcategory" TEXT,
  "englishName" TEXT NOT NULL,
  "proposedUrduName" TEXT,
  "englishAliases" TEXT,
  "urduAliases" TEXT,
  "transliteration" TEXT,
  "suggestedCategory" TEXT NOT NULL,
  "suggestedSubcategory" TEXT,
  "normalizedTerms" TEXT NOT NULL,
  "matchStatus" TEXT NOT NULL,
  "matchedComplaintId" TEXT,
  "matchedComplaintName" TEXT,
  "matchReason" TEXT,
  "needsUrduReview" BOOLEAN NOT NULL DEFAULT false,
  "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "reviewNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChiefComplaintCandidate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ChiefComplaintCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChiefComplaintCandidate_candidateKey_key" ON "ChiefComplaintCandidate"("candidateKey");
CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_sourceId_idx" ON "ChiefComplaintCandidate"("sourceId");
CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_reviewStatus_idx" ON "ChiefComplaintCandidate"("reviewStatus");
CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_matchStatus_idx" ON "ChiefComplaintCandidate"("matchStatus");
CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_needsUrduReview_idx" ON "ChiefComplaintCandidate"("needsUrduReview");
CREATE INDEX IF NOT EXISTS "ChiefComplaintCandidate_matchedComplaintId_idx" ON "ChiefComplaintCandidate"("matchedComplaintId");

CREATE TABLE IF NOT EXISTS "ChiefComplaintOrigin" (
  "id" TEXT NOT NULL,
  "originKey" TEXT NOT NULL,
  "chiefComplaintId" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "sourceName" TEXT NOT NULL,
  "sourceVersionId" TEXT,
  "documentId" TEXT,
  "pageNumber" INTEGER,
  "originalText" TEXT NOT NULL,
  "knowledgeEntryId" TEXT,
  "approvedBy" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChiefComplaintOrigin_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ChiefComplaintOrigin_chiefComplaintId_fkey" FOREIGN KEY ("chiefComplaintId") REFERENCES "ChiefComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ChiefComplaintOrigin_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChiefComplaintOrigin_originKey_key" ON "ChiefComplaintOrigin"("originKey");
CREATE INDEX IF NOT EXISTS "ChiefComplaintOrigin_chiefComplaintId_idx" ON "ChiefComplaintOrigin"("chiefComplaintId");
CREATE INDEX IF NOT EXISTS "ChiefComplaintOrigin_sourceId_idx" ON "ChiefComplaintOrigin"("sourceId");
