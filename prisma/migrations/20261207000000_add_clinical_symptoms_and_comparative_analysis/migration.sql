-- Phase 2: Clinical Symptoms Library & Multi-Book Comparative Remedy Analysis (additive & reversible)
CREATE TABLE IF NOT EXISTS "ClinicalSymptom" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT,
  "englishName" TEXT NOT NULL,
  "urduName" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "subcategory" TEXT,
  "location" TEXT,
  "sensation" TEXT,
  "modalities" TEXT,
  "aggravatingFactors" TEXT,
  "amelioratingFactors" TEXT,
  "concomitantSymptoms" TEXT,
  "timeConditions" TEXT,
  "laterality" TEXT,
  "englishAliases" TEXT,
  "urduAliases" TEXT,
  "transliteration" TEXT,
  "normalizedSearchTerms" TEXT,
  "scopeKey" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicalSymptom_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ClinicalSymptom_scopeKey_key" ON "ClinicalSymptom"("scopeKey");
CREATE INDEX IF NOT EXISTS "ClinicalSymptom_tenantId_idx" ON "ClinicalSymptom"("tenantId");
CREATE INDEX IF NOT EXISTS "ClinicalSymptom_category_idx" ON "ClinicalSymptom"("category");
CREATE INDEX IF NOT EXISTS "ClinicalSymptom_isActive_idx" ON "ClinicalSymptom"("isActive");
CREATE INDEX IF NOT EXISTS "ClinicalSymptom_englishName_idx" ON "ClinicalSymptom"("englishName");
CREATE INDEX IF NOT EXISTS "ClinicalSymptom_urduName_idx" ON "ClinicalSymptom"("urduName");

CREATE TABLE IF NOT EXISTS "ChiefComplaintSymptom" (
  "id" TEXT NOT NULL,
  "chiefComplaintId" TEXT NOT NULL,
  "clinicalSymptomId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChiefComplaintSymptom_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ChiefComplaintSymptom_chiefComplaintId_fkey" FOREIGN KEY ("chiefComplaintId") REFERENCES "ChiefComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ChiefComplaintSymptom_clinicalSymptomId_fkey" FOREIGN KEY ("clinicalSymptomId") REFERENCES "ClinicalSymptom"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ChiefComplaintSymptom_chiefComplaintId_clinicalSymptomId_key" ON "ChiefComplaintSymptom"("chiefComplaintId", "clinicalSymptomId");
CREATE INDEX IF NOT EXISTS "ChiefComplaintSymptom_chiefComplaintId_idx" ON "ChiefComplaintSymptom"("chiefComplaintId");
CREATE INDEX IF NOT EXISTS "ChiefComplaintSymptom_clinicalSymptomId_idx" ON "ChiefComplaintSymptom"("clinicalSymptomId");

CREATE TABLE IF NOT EXISTS "SymptomSourceReference" (
  "id" TEXT NOT NULL,
  "referenceKey" TEXT NOT NULL,
  "clinicalSymptomId" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "sourceName" TEXT NOT NULL,
  "edition" TEXT,
  "sourceVersionId" TEXT,
  "documentId" TEXT,
  "pageNumber" INTEGER,
  "originalText" TEXT NOT NULL,
  "knowledgeEntryId" TEXT,
  "approvedBy" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SymptomSourceReference_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SymptomSourceReference_clinicalSymptomId_fkey" FOREIGN KEY ("clinicalSymptomId") REFERENCES "ClinicalSymptom"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SymptomSourceReference_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "SymptomSourceReference_referenceKey_key" ON "SymptomSourceReference"("referenceKey");
CREATE INDEX IF NOT EXISTS "SymptomSourceReference_clinicalSymptomId_idx" ON "SymptomSourceReference"("clinicalSymptomId");
CREATE INDEX IF NOT EXISTS "SymptomSourceReference_sourceId_idx" ON "SymptomSourceReference"("sourceId");

CREATE TABLE IF NOT EXISTS "SymptomDiscoveryCandidate" (
  "id" TEXT NOT NULL,
  "candidateKey" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "sourceVersionId" TEXT,
  "documentId" TEXT,
  "edition" TEXT,
  "pageNumber" INTEGER,
  "knowledgeEntryId" TEXT,
  "quickPrescriberEntryId" TEXT,
  "originalText" TEXT NOT NULL,
  "extractedCategory" TEXT,
  "extractedSubcategory" TEXT,
  "englishName" TEXT NOT NULL,
  "proposedUrduName" TEXT NOT NULL,
  "linkedComplaintId" TEXT,
  "linkedComplaintName" TEXT,
  "location" TEXT,
  "sensation" TEXT,
  "modalities" TEXT,
  "aggravatingFactors" TEXT,
  "amelioratingFactors" TEXT,
  "concomitantSymptoms" TEXT,
  "timeConditions" TEXT,
  "laterality" TEXT,
  "englishAliases" TEXT,
  "urduAliases" TEXT,
  "transliteration" TEXT,
  "suggestedCategory" TEXT NOT NULL,
  "suggestedSubcategory" TEXT,
  "normalizedTerms" TEXT NOT NULL,
  "matchStatus" TEXT NOT NULL,
  "matchConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "matchedSymptomId" TEXT,
  "matchedSymptomName" TEXT,
  "matchReason" TEXT,
  "translationSource" TEXT,
  "translationMethod" TEXT,
  "translationConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "translationStatus" TEXT NOT NULL DEFAULT 'AUTO_GENERATED',
  "needsUrduReview" BOOLEAN NOT NULL DEFAULT false,
  "workflowStatus" TEXT NOT NULL DEFAULT 'NEW',
  "reviewReason" TEXT,
  "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "reviewNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SymptomDiscoveryCandidate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SymptomDiscoveryCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_candidateKey_key" ON "SymptomDiscoveryCandidate"("candidateKey");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_sourceId_idx" ON "SymptomDiscoveryCandidate"("sourceId");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_workflowStatus_idx" ON "SymptomDiscoveryCandidate"("workflowStatus");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_reviewStatus_idx" ON "SymptomDiscoveryCandidate"("reviewStatus");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_matchStatus_idx" ON "SymptomDiscoveryCandidate"("matchStatus");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_matchedSymptomId_idx" ON "SymptomDiscoveryCandidate"("matchedSymptomId");
CREATE INDEX IF NOT EXISTS "SymptomDiscoveryCandidate_linkedComplaintId_idx" ON "SymptomDiscoveryCandidate"("linkedComplaintId");

CREATE TABLE IF NOT EXISTS "RemedySymptomEvidence" (
  "id" TEXT NOT NULL,
  "evidenceKey" TEXT NOT NULL,
  "clinicalSymptomId" TEXT NOT NULL,
  "remedyName" TEXT NOT NULL,
  "potency" TEXT,
  "relationshipType" TEXT NOT NULL DEFAULT 'single',
  "sourceId" TEXT NOT NULL,
  "sourceName" TEXT NOT NULL,
  "edition" TEXT,
  "sourceVersionId" TEXT,
  "pageNumber" INTEGER,
  "originalExcerpt" TEXT NOT NULL,
  "evidenceStrength" TEXT NOT NULL DEFAULT 'DIRECT',
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RemedySymptomEvidence_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RemedySymptomEvidence_clinicalSymptomId_fkey" FOREIGN KEY ("clinicalSymptomId") REFERENCES "ClinicalSymptom"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RemedySymptomEvidence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "KnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "RemedySymptomEvidence_evidenceKey_key" ON "RemedySymptomEvidence"("evidenceKey");
CREATE INDEX IF NOT EXISTS "RemedySymptomEvidence_clinicalSymptomId_idx" ON "RemedySymptomEvidence"("clinicalSymptomId");
CREATE INDEX IF NOT EXISTS "RemedySymptomEvidence_remedyName_idx" ON "RemedySymptomEvidence"("remedyName");
CREATE INDEX IF NOT EXISTS "RemedySymptomEvidence_sourceId_idx" ON "RemedySymptomEvidence"("sourceId");
CREATE INDEX IF NOT EXISTS "RemedySymptomEvidence_isPublished_idx" ON "RemedySymptomEvidence"("isPublished");

CREATE TABLE IF NOT EXISTS "RemedyComparisonSession" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "patientId" TEXT,
  "chiefComplaintsJson" TEXT NOT NULL,
  "selectedSymptomsJson" TEXT NOT NULL,
  "algorithmVersion" TEXT NOT NULL DEFAULT 'v1.0',
  "sourcesCheckedJson" TEXT NOT NULL,
  "insufficientEvidence" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RemedyComparisonSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RemedyComparisonSession_tenantId_doctorId_idx" ON "RemedyComparisonSession"("tenantId", "doctorId");
CREATE INDEX IF NOT EXISTS "RemedyComparisonSession_tenantId_patientId_idx" ON "RemedyComparisonSession"("tenantId", "patientId");

CREATE TABLE IF NOT EXISTS "RemedyComparisonResult" (
  "id" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "rank" INTEGER NOT NULL,
  "remedyName" TEXT NOT NULL,
  "correspondenceScore" DOUBLE PRECISION NOT NULL,
  "matchedSymptomsJson" TEXT NOT NULL,
  "unmatchedSymptomsJson" TEXT NOT NULL,
  "contradictoryEvidenceJson" TEXT,
  "supportingSourcesJson" TEXT NOT NULL,
  "potencySummary" TEXT,
  "selectedByDoctor" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "RemedyComparisonResult_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RemedyComparisonResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "RemedyComparisonSession"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "RemedyComparisonResult_sessionId_rank_idx" ON "RemedyComparisonResult"("sessionId", "rank");
