"use server";

import { revalidatePath as nextRevalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  assertSameOriginFromHeaders,
  requireApprovedDoctor,
  requireSuperAdmin,
} from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import {
  filterClinicalSymptoms,
  type ClinicalSymptomOption,
} from "@/lib/clinical-symptom-search";
import {
  buildSymptomScopeKey,
  compareSymptomCandidateWithMaster,
  discoverClinicalSymptomsFromQuickPrescriber,
  parseClinicalSymptomAttributes,
} from "@/lib/clinical-symptom-discovery";
import {
  normalizeEnglishTerm,
  normalizeUrduTerm,
} from "@/lib/complaint-discovery";
import { validateUrduTranslation } from "@/lib/urdu-medical-translator";

function revalidateSymptomPaths() {
  for (const path of [
    "/super-admin/knowledge-library",
    "/prescriptions/new",
    "/clinical-library",
  ]) {
    try {
      nextRevalidatePath(path);
    } catch {
      // No-op outside Next.js request context
    }
  }
}

export async function getClinicalSymptomOptions(): Promise<
  ClinicalSymptomOption[]
> {
  await requireApprovedDoctor();

  const rows = await db.clinicalSymptom.findMany({
    where: { tenantId: null, isActive: true },
    include: {
      complaintLinks: {
        include: {
          chiefComplaint: {
            select: { id: true, name: true },
          },
        },
      },
    },
    orderBy: [{ displayOrder: "asc" }, { englishName: "asc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    englishName: r.englishName,
    urduName: r.urduName,
    category: r.category,
    subcategory: r.subcategory,
    location: r.location,
    sensation: r.sensation,
    modalities: r.modalities,
    aggravatingFactors: r.aggravatingFactors,
    amelioratingFactors: r.amelioratingFactors,
    concomitantSymptoms: r.concomitantSymptoms,
    timeConditions: r.timeConditions,
    laterality: r.laterality,
    englishAliases: r.englishAliases,
    urduAliases: r.urduAliases,
    transliteration: r.transliteration,
    normalizedSearchTerms: r.normalizedSearchTerms,
    linkedComplaintIds: r.complaintLinks.map((l) => l.chiefComplaint.id),
    linkedComplaintNames: r.complaintLinks.map((l) => l.chiefComplaint.name),
    isActive: r.isActive,
  }));
}

export async function searchClinicalSymptoms(
  query: string,
  category?: string | null
): Promise<ClinicalSymptomOption[]> {
  const all = await getClinicalSymptomOptions();
  return filterClinicalSymptoms(all, query, category).slice(0, 60);
}

export async function getRelatedClinicalSymptomsForComplaints(
  complaintNames: string[]
): Promise<ClinicalSymptomOption[]> {
  const all = await getClinicalSymptomOptions();
  if (!complaintNames || complaintNames.length === 0) {
    return all.slice(0, 20);
  }
  const cleanSet = new Set(
    complaintNames.map((n) => normalizeEnglishTerm(n)).filter(Boolean)
  );
  const direct = all.filter((s) =>
    (s.linkedComplaintNames || []).some((cn) =>
      cleanSet.has(normalizeEnglishTerm(cn))
    )
  );
  if (direct.length > 0) return direct.slice(0, 30);

  // Fallback keyword match on symptom name if no explicit link exists yet
  return all
    .filter((s) => {
      const symNorm = normalizeEnglishTerm(s.englishName);
      return Array.from(cleanSet).some((cn) => symNorm.includes(cn));
    })
    .slice(0, 30);
}

// ================= SUPER ADMIN SYMPTOM DISCOVERY & REVIEW =================

export async function getDiscoveredClinicalSymptoms(filters?: {
  filter?: string;
  sourceId?: string;
  page?: number;
  pageSize?: number;
}) {
  await requireSuperAdmin();

  const whereSource = filters?.sourceId ? { sourceId: filters.sourceId } : {};
  const page = Math.max(1, filters?.page || 1);
  const pageSize = Math.min(100, Math.max(10, filters?.pageSize || 50));

  const [allForCounts, masterSymptoms, masterComplaints] = await Promise.all([
    db.symptomDiscoveryCandidate.findMany({
      where: {
        ...whereSource,
        workflowStatus: { not: "ARCHIVED_REJECTED" },
        reviewStatus: { not: "REJECTED" },
      },
      include: {
        source: {
          select: { id: true, name: true, slug: true, edition: true },
        },
      },
      orderBy: [
        { workflowStatus: "asc" },
        { pageNumber: "asc" },
        { englishName: "asc" },
      ],
    }),
    db.clinicalSymptom.findMany({
      where: { tenantId: null, isActive: true },
      select: { id: true, englishName: true, urduName: true, category: true },
      orderBy: { englishName: "asc" },
    }),
    db.chiefComplaint.findMany({
      where: { tenantId: null, isActive: true },
      select: { id: true, name: true, urduName: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const counts = {
    all: allForCounts.length,
    newCount: allForCounts.filter((c) => c.workflowStatus === "NEW").length,
    needsReviewCount: allForCounts.filter(
      (c) => c.workflowStatus === "NEEDS_REVIEW"
    ).length,
    autoMatchedCount: allForCounts.filter(
      (c) => c.workflowStatus === "AUTO_MATCHED"
    ).length,
    addedCount: allForCounts.filter((c) => c.workflowStatus === "ADDED").length,
  };

  const filterKey = filters?.filter || "NEW";
  const filtered = allForCounts.filter((c) => {
    switch (filterKey) {
      case "NEW":
        return c.workflowStatus === "NEW";
      case "NEEDS_REVIEW":
        return c.workflowStatus === "NEEDS_REVIEW";
      case "AUTO_MATCHED":
        return c.workflowStatus === "AUTO_MATCHED";
      case "ADDED":
        return c.workflowStatus === "ADDED";
      case "ALL":
      default:
        return true;
    }
  });

  const start = (page - 1) * pageSize;
  return {
    candidates: filtered.slice(start, start + pageSize),
    totalFiltered: filtered.length,
    counts,
    masterSymptoms,
    masterComplaints,
  };
}

export async function runQuickPrescriberSymptomDiscoveryAction() {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const report = await discoverClinicalSymptomsFromQuickPrescriber(
    session.doctor.id
  );

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "RUN_QUICK_PRESCRIBER_SYMPTOM_DISCOVERY",
    outcome: "SUCCESS",
    metadata: {
      adminEmail: session.doctor.email,
      ...report,
    },
  });

  revalidateSymptomPaths();
  return report;
}

const updateSymptomCandidateSchema = z.object({
  candidateId: z.string().min(1),
  englishName: z.string().trim().min(2).max(240),
  proposedUrduName: z.string().trim().min(1).max(240),
  linkedComplaintId: z.string().optional().nullable(),
  suggestedCategory: z.string().trim().min(2).max(120),
  englishAliases: z.string().trim().max(400).optional().nullable(),
  urduAliases: z.string().trim().max(400).optional().nullable(),
  transliteration: z.string().trim().max(240).optional().nullable(),
  location: z.string().trim().max(160).optional().nullable(),
  sensation: z.string().trim().max(160).optional().nullable(),
  aggravatingFactors: z.string().trim().max(240).optional().nullable(),
  amelioratingFactors: z.string().trim().max(240).optional().nullable(),
  concomitantSymptoms: z.string().trim().max(240).optional().nullable(),
  timeConditions: z.string().trim().max(160).optional().nullable(),
  laterality: z.string().trim().max(60).optional().nullable(),
});

export async function updateSymptomCandidateAction(
  rawInput: z.input<typeof updateSymptomCandidateSchema>
) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const input = updateSymptomCandidateSchema.parse(rawInput);
  const existing = await db.symptomDiscoveryCandidate.findUnique({
    where: { id: input.candidateId },
  });
  if (!existing) throw new Error("Symptom candidate not found.");

  const urduCheck = validateUrduTranslation(
    input.proposedUrduName,
    input.englishName
  );
  if (!urduCheck.valid) {
    throw new Error(`Valid Urdu script translation required (${urduCheck.reason}).`);
  }

  const [masterSymptoms, linkedComplaint] = await Promise.all([
    db.clinicalSymptom.findMany({ where: { tenantId: null } }),
    input.linkedComplaintId
      ? db.chiefComplaint.findUnique({
          where: { id: input.linkedComplaintId },
          select: { id: true, name: true },
        })
      : Promise.resolve(null),
  ]);

  const attrs = parseClinicalSymptomAttributes(input.englishName);
  const cmp = compareSymptomCandidateWithMaster(
    input.englishName,
    input.proposedUrduName,
    {
      location: input.location ?? attrs.location,
      sensation: input.sensation ?? attrs.sensation,
      modalities: attrs.modalities,
      aggravatingFactors: input.aggravatingFactors ?? attrs.aggravatingFactors,
      amelioratingFactors: input.amelioratingFactors ?? attrs.amelioratingFactors,
      concomitantSymptoms: input.concomitantSymptoms ?? attrs.concomitantSymptoms,
      timeConditions: input.timeConditions ?? attrs.timeConditions,
      laterality: input.laterality ?? attrs.laterality,
    },
    masterSymptoms
  );

  const isAutoMatched =
    (cmp.matchStatus === "EXACT_EXISTING" || cmp.matchStatus === "EXISTING_ALIAS") &&
    Boolean(cmp.matchedSymptomId);
  const needsSimReview =
    cmp.matchStatus === "SIMILAR_EXISTING" ||
    cmp.matchStatus === "NEEDS_MANUAL_REVIEW";

  const updated = await db.symptomDiscoveryCandidate.update({
    where: { id: input.candidateId },
    data: {
      englishName: input.englishName,
      proposedUrduName: input.proposedUrduName.trim(),
      linkedComplaintId: linkedComplaint?.id || null,
      linkedComplaintName: linkedComplaint?.name || null,
      suggestedCategory: input.suggestedCategory,
      englishAliases: input.englishAliases?.trim() || null,
      urduAliases: input.urduAliases?.trim() || null,
      transliteration: input.transliteration?.trim() || null,
      location: input.location?.trim() || attrs.location,
      sensation: input.sensation?.trim() || attrs.sensation,
      aggravatingFactors: input.aggravatingFactors?.trim() || attrs.aggravatingFactors,
      amelioratingFactors:
        input.amelioratingFactors?.trim() || attrs.amelioratingFactors,
      concomitantSymptoms:
        input.concomitantSymptoms?.trim() || attrs.concomitantSymptoms,
      timeConditions: input.timeConditions?.trim() || attrs.timeConditions,
      laterality: input.laterality?.trim() || attrs.laterality,
      matchStatus: cmp.matchStatus,
      matchConfidence: cmp.matchConfidence,
      matchedSymptomId: cmp.matchedSymptomId,
      matchedSymptomName: cmp.matchedSymptomName,
      matchReason: cmp.matchReason,
      translationSource: "MANUALLY_EDITED",
      translationMethod: "manual",
      translationConfidence: 1.0,
      translationStatus: "EDITED",
      needsUrduReview: false,
      workflowStatus: isAutoMatched
        ? "AUTO_MATCHED"
        : needsSimReview
        ? "NEEDS_REVIEW"
        : "NEW",
      reviewReason: needsSimReview ? cmp.matchReason : null,
      reviewStatus: isAutoMatched ? "MERGED" : "PENDING",
    },
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "UPDATE_DISCOVERED_CLINICAL_SYMPTOM",
    outcome: "SUCCESS",
    metadata: {
      candidateId: updated.id,
      englishName: updated.englishName,
      adminEmail: session.doctor.email,
    },
  });

  revalidateSymptomPaths();
  return updated;
}

async function attachRemedyEvidenceInTx(
  tx: any,
  params: {
    symptomId: string;
    candidate: any;
    isSourcePublished: boolean;
  }
) {
  const sourceName = params.candidate.source?.name || "Knowledge Source";
  const edition = params.candidate.edition || params.candidate.source?.edition || null;

  if (params.candidate.quickPrescriberEntryId) {
    const qpRemedies = await tx.quickPrescriberRemedy.findMany({
      where: { entryId: params.candidate.quickPrescriberEntryId },
    });
    for (const rem of qpRemedies) {
      const evidenceKey = `${params.symptomId}:${params.candidate.sourceId}:${rem.remedyName.toLowerCase()}:${params.candidate.pageNumber ?? 0}`;
      await tx.remedySymptomEvidence.upsert({
        where: { evidenceKey },
        create: {
          evidenceKey,
          clinicalSymptomId: params.symptomId,
          remedyName: rem.remedyName,
          potency: rem.potency,
          relationshipType: rem.relationshipType,
          sourceId: params.candidate.sourceId,
          sourceName,
          edition,
          sourceVersionId: params.candidate.sourceVersionId,
          pageNumber: params.candidate.pageNumber,
          originalExcerpt: params.candidate.originalText,
          evidenceStrength: "DIRECT",
          isPublished: params.isSourcePublished,
        },
        update: {
          potency: rem.potency,
          isPublished: params.isSourcePublished,
        },
      });
    }
  }

  if (params.candidate.knowledgeEntryId) {
    const klRemedies = await tx.knowledgeEntryRemedy.findMany({
      where: { entryId: params.candidate.knowledgeEntryId },
      include: { remedy: { select: { originalName: true, normalizedName: true } } },
    });
    for (const kr of klRemedies) {
      const remedyName = kr.remedy?.originalName || kr.remedy?.normalizedName;
      if (!remedyName) continue;
      const evidenceKey = `${params.symptomId}:${params.candidate.sourceId}:${remedyName.toLowerCase()}:${params.candidate.pageNumber ?? 0}`;
      await tx.remedySymptomEvidence.upsert({
        where: { evidenceKey },
        create: {
          evidenceKey,
          clinicalSymptomId: params.symptomId,
          remedyName,
          potency: kr.potency,
          relationshipType: kr.relationshipType || "single",
          sourceId: params.candidate.sourceId,
          sourceName,
          edition,
          sourceVersionId: params.candidate.sourceVersionId,
          pageNumber: params.candidate.pageNumber,
          originalExcerpt: params.candidate.originalText,
          evidenceStrength: "DIRECT",
          isPublished: params.isSourcePublished,
        },
        update: {
          potency: kr.potency,
          isPublished: params.isSourcePublished,
        },
      });
    }
  }
}

export async function approveSymptomCandidateAction(input: {
  candidateId: string;
  englishName?: string;
  proposedUrduName?: string;
  linkedComplaintId?: string | null;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const candidate = await db.symptomDiscoveryCandidate.findUnique({
    where: { id: input.candidateId },
    include: { source: { select: { id: true, name: true, edition: true, status: true } } },
  });
  if (!candidate) throw new Error("Symptom candidate not found.");

  if (candidate.workflowStatus === "ADDED" || candidate.reviewStatus === "APPROVED") {
    const existingSym = candidate.matchedSymptomId
      ? await db.clinicalSymptom.findUnique({
          where: { id: candidate.matchedSymptomId },
        })
      : null;
    if (existingSym) {
      return {
        success: true,
        alreadyProcessed: true,
        createdNew: false,
        symptom: existingSym,
      };
    }
  }

  const englishName = (input.englishName ?? candidate.englishName).trim();
  const urduName = (input.proposedUrduName ?? candidate.proposedUrduName).trim();
  const urduCheck = validateUrduTranslation(urduName, englishName);
  if (!urduCheck.valid) {
    throw new Error(
      `Valid Urdu script translation is required before approving (${urduCheck.reason}).`
    );
  }

  const linkedComplaintId =
    input.linkedComplaintId !== undefined
      ? input.linkedComplaintId
      : candidate.linkedComplaintId;

  const isSourcePublished =
    candidate.source?.status === "PUBLISHED" ||
    candidate.source?.status === "APPROVED";

  const result = await db.$transaction(async (tx) => {
    const scopeKey = buildSymptomScopeKey(englishName);
    let symptom = await tx.clinicalSymptom.findUnique({ where: { scopeKey } });
    let createdNew = false;

    if (!symptom) {
      const maxOrder = await tx.clinicalSymptom.aggregate({
        _max: { displayOrder: true },
      });
      try {
        symptom = await tx.clinicalSymptom.create({
          data: {
            tenantId: null,
            englishName,
            urduName,
            category: candidate.suggestedCategory,
            subcategory: candidate.suggestedSubcategory,
            location: candidate.location,
            sensation: candidate.sensation,
            modalities: candidate.modalities,
            aggravatingFactors: candidate.aggravatingFactors,
            amelioratingFactors: candidate.amelioratingFactors,
            concomitantSymptoms: candidate.concomitantSymptoms,
            timeConditions: candidate.timeConditions,
            laterality: candidate.laterality,
            englishAliases: candidate.englishAliases,
            urduAliases: candidate.urduAliases,
            transliteration: candidate.transliteration,
            normalizedSearchTerms: candidate.normalizedTerms,
            scopeKey,
            isActive: true,
            displayOrder: (maxOrder._max.displayOrder || 100) + 1,
          },
        });
        createdNew = true;
      } catch (err: any) {
        if (err?.code === "P2002") {
          const concurrent = await tx.clinicalSymptom.findUnique({
            where: { scopeKey },
          });
          if (!concurrent) throw err;
          symptom = concurrent;
        } else {
          throw err;
        }
      }
    }

    if (linkedComplaintId) {
      await tx.chiefComplaintSymptom.upsert({
        where: {
          chiefComplaintId_clinicalSymptomId: {
            chiefComplaintId: linkedComplaintId,
            clinicalSymptomId: symptom.id,
          },
        },
        create: {
          chiefComplaintId: linkedComplaintId,
          clinicalSymptomId: symptom.id,
        },
        update: {},
      });
    }

    const referenceKey = `${symptom.id}:${candidate.sourceId}:${candidate.pageNumber ?? 0}:${normalizeEnglishTerm(candidate.originalText)}`;
    await tx.symptomSourceReference.upsert({
      where: { referenceKey },
      create: {
        referenceKey,
        clinicalSymptomId: symptom.id,
        sourceId: candidate.sourceId,
        sourceName: candidate.source.name,
        edition: candidate.edition || candidate.source.edition || null,
        sourceVersionId: candidate.sourceVersionId,
        documentId: candidate.documentId,
        pageNumber: candidate.pageNumber,
        originalText: candidate.originalText,
        knowledgeEntryId: candidate.knowledgeEntryId,
        approvedBy: session.doctor.id,
      },
      update: {
        approvedBy: session.doctor.id,
        approvedAt: new Date(),
      },
    });

    await attachRemedyEvidenceInTx(tx, {
      symptomId: symptom.id,
      candidate,
      isSourcePublished,
    });

    await tx.symptomDiscoveryCandidate.update({
      where: { id: candidate.id },
      data: {
        englishName,
        proposedUrduName: urduName,
        linkedComplaintId: linkedComplaintId || null,
        workflowStatus: "ADDED",
        translationStatus: "APPROVED",
        needsUrduReview: false,
        reviewStatus: "APPROVED",
        reviewReason: null,
        matchedSymptomId: symptom.id,
        matchedSymptomName: symptom.englishName,
        reviewedBy: session.doctor.id,
        reviewedAt: new Date(),
      },
    });

    return { symptom, createdNew };
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "APPROVE_DISCOVERED_CLINICAL_SYMPTOM",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      clinicalSymptomId: result.symptom.id,
      englishName,
      urduName,
      createdNew: result.createdNew,
      adminEmail: session.doctor.email,
    },
  });

  revalidateSymptomPaths();
  return {
    success: true,
    alreadyProcessed: false,
    createdNew: result.createdNew,
    symptom: result.symptom,
  };
}

export async function mergeSymptomCandidateAction(input: {
  candidateId: string;
  targetSymptomId: string;
  addAsAlias?: boolean;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const [candidate, target] = await Promise.all([
    db.symptomDiscoveryCandidate.findUnique({
      where: { id: input.candidateId },
      include: { source: { select: { id: true, name: true, edition: true, status: true } } },
    }),
    db.clinicalSymptom.findUnique({ where: { id: input.targetSymptomId } }),
  ]);

  if (!candidate || !target) {
    throw new Error("Candidate or target clinical symptom not found.");
  }

  const isSourcePublished =
    candidate.source?.status === "PUBLISHED" ||
    candidate.source?.status === "APPROVED";

  await db.$transaction(async (tx) => {
    if (input.addAsAlias !== false) {
      const existingEng = (target.englishAliases || "")
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const engSet = new Set(existingEng.map((s) => normalizeEnglishTerm(s)));
      if (!engSet.has(normalizeEnglishTerm(candidate.englishName))) {
        existingEng.push(candidate.englishName);
      }

      const existingUr = (target.urduAliases || "")
        .split(/[,;/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const urSet = new Set(existingUr.map((s) => normalizeUrduTerm(s)));
      if (
        candidate.proposedUrduName &&
        !urSet.has(normalizeUrduTerm(candidate.proposedUrduName))
      ) {
        existingUr.push(candidate.proposedUrduName);
      }

      await tx.clinicalSymptom.update({
        where: { id: target.id },
        data: {
          englishAliases: existingEng.join(", ") || null,
          urduAliases: existingUr.join(", ") || null,
        },
      });
    }

    const referenceKey = `${target.id}:${candidate.sourceId}:${candidate.pageNumber ?? 0}:${normalizeEnglishTerm(candidate.originalText)}`;
    await tx.symptomSourceReference.upsert({
      where: { referenceKey },
      create: {
        referenceKey,
        clinicalSymptomId: target.id,
        sourceId: candidate.sourceId,
        sourceName: candidate.source.name,
        edition: candidate.edition || candidate.source.edition || null,
        sourceVersionId: candidate.sourceVersionId,
        documentId: candidate.documentId,
        pageNumber: candidate.pageNumber,
        originalText: candidate.originalText,
        knowledgeEntryId: candidate.knowledgeEntryId,
        approvedBy: session.doctor.id,
      },
      update: {
        approvedBy: session.doctor.id,
        approvedAt: new Date(),
      },
    });

    await attachRemedyEvidenceInTx(tx, {
      symptomId: target.id,
      candidate,
      isSourcePublished,
    });

    await tx.symptomDiscoveryCandidate.update({
      where: { id: candidate.id },
      data: {
        workflowStatus: "AUTO_MATCHED",
        reviewStatus: "MERGED",
        matchedSymptomId: target.id,
        matchedSymptomName: target.englishName,
        reviewedBy: session.doctor.id,
        reviewedAt: new Date(),
      },
    });
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "MERGE_DISCOVERED_CLINICAL_SYMPTOM",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      targetSymptomId: target.id,
      adminEmail: session.doctor.email,
    },
  });

  revalidateSymptomPaths();
  return { success: true };
}

export async function rejectSymptomCandidateAction(input: {
  candidateId: string;
  reviewNotes?: string;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const candidate = await db.symptomDiscoveryCandidate.findUnique({
    where: { id: input.candidateId },
  });
  if (!candidate) throw new Error("Symptom candidate not found.");

  await db.symptomDiscoveryCandidate.update({
    where: { id: candidate.id },
    data: {
      workflowStatus: "ARCHIVED_REJECTED",
      reviewStatus: "REJECTED",
      reviewedBy: session.doctor.id,
      reviewedAt: new Date(),
      reviewNotes: input.reviewNotes?.trim() || null,
    },
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "REJECT_DISCOVERED_CLINICAL_SYMPTOM",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      englishName: candidate.englishName,
      adminEmail: session.doctor.email,
    },
  });

  revalidateSymptomPaths();
  return { success: true };
}

export async function bulkApproveSymptomCandidatesAction(candidateIds: string[]) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const eligible = await db.symptomDiscoveryCandidate.findMany({
    where: {
      id: { in: candidateIds },
      workflowStatus: "NEW",
      reviewStatus: "PENDING",
      needsUrduReview: false,
    },
    select: { id: true, englishName: true, proposedUrduName: true },
  });

  let approvedCount = 0;
  for (const item of eligible) {
    if (!validateUrduTranslation(item.proposedUrduName, item.englishName).valid) {
      continue;
    }
    await approveSymptomCandidateAction({ candidateId: item.id });
    approvedCount++;
  }

  return {
    success: true,
    approvedCount,
    skippedCount: candidateIds.length - approvedCount,
  };
}

export async function runGlobalDeduplicationRepairAction() {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const { runGlobalDeduplicationRepair } = await import(
    "@/lib/global-deduplication"
  );
  const report = await runGlobalDeduplicationRepair();

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "RUN_GLOBAL_DEDUPLICATION_REPAIR",
    outcome: "SUCCESS",
    metadata: {
      adminEmail: session.doctor.email,
      ...report,
    },
  });

  revalidateSymptomPaths();
  return report;
}
