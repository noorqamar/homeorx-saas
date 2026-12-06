"use server";

import { revalidatePath as nextRevalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertSameOriginFromHeaders, requireSuperAdmin } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import {
  buildMasterScopeKey,
  compareCandidateWithMasterLibrary,
  discoverComplaintsFromKnowledgeSource,
  discoverComplaintsFromQuickPrescriber,
  normalizeEnglishTerm,
  normalizeUrduTerm,
} from "@/lib/complaint-discovery";

function revalidateComplaintPaths() {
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

const updateCandidateSchema = z.object({
  candidateId: z.string().min(1),
  englishName: z.string().trim().min(2).max(160),
  proposedUrduName: z.string().trim().max(160).optional().nullable(),
  englishAliases: z.string().trim().max(400).optional().nullable(),
  urduAliases: z.string().trim().max(400).optional().nullable(),
  transliteration: z.string().trim().max(240).optional().nullable(),
  suggestedCategory: z.string().trim().min(2).max(120),
  suggestedSubcategory: z.string().trim().max(120).optional().nullable(),
});

export async function getDiscoveredComplaintCandidates(filters?: {
  filter?: string;
  sourceId?: string;
  page?: number;
  pageSize?: number;
}) {
  await requireSuperAdmin();

  const whereSource = filters?.sourceId ? { sourceId: filters.sourceId } : {};
  const page = Math.max(1, filters?.page || 1);
  const pageSize = Math.min(100, Math.max(10, filters?.pageSize || 50));

  const [allForCounts, masterComplaints, origins] = await Promise.all([
    db.chiefComplaintCandidate.findMany({
      where: whereSource,
      include: {
        source: {
          select: { id: true, name: true, slug: true, sourceType: true },
        },
      },
      orderBy: [
        { reviewStatus: "asc" },
        { pageNumber: "asc" },
        { englishName: "asc" },
      ],
    }),
    db.chiefComplaint.findMany({
      where: { tenantId: null, isActive: true },
      select: {
        id: true,
        name: true,
        urduName: true,
        category: true,
      },
      orderBy: [{ name: "asc" }],
    }),
    db.chiefComplaintOrigin.findMany({
      orderBy: { approvedAt: "desc" },
      take: 100,
    }),
  ]);

  const counts = {
    all: allForCounts.length,
    pending: allForCounts.filter((c) => c.reviewStatus === "PENDING").length,
    newCandidates: allForCounts.filter(
      (c) => c.reviewStatus === "PENDING" && c.matchStatus === "NEW_CANDIDATE"
    ).length,
    existingDuplicates: allForCounts.filter(
      (c) =>
        c.matchStatus === "EXACT_EXISTING" || c.matchStatus === "ALIAS_EXISTING"
    ).length,
    similarComplaints: allForCounts.filter(
      (c) =>
        c.matchStatus === "SIMILAR_EXISTING" ||
        c.matchStatus === "NEEDS_MANUAL_REVIEW"
    ).length,
    needsUrduReview: allForCounts.filter(
      (c) => c.reviewStatus === "PENDING" && c.needsUrduReview
    ).length,
    approved: allForCounts.filter(
      (c) => c.reviewStatus === "APPROVED" || c.reviewStatus === "MERGED"
    ).length,
    rejected: allForCounts.filter((c) => c.reviewStatus === "REJECTED").length,
  };

  const filterKey = filters?.filter || "ALL";
  const filtered = allForCounts.filter((c) => {
    switch (filterKey) {
      case "NEW":
        return c.reviewStatus === "PENDING" && c.matchStatus === "NEW_CANDIDATE";
      case "DUPLICATES":
        return (
          c.matchStatus === "EXACT_EXISTING" || c.matchStatus === "ALIAS_EXISTING"
        );
      case "SIMILAR":
        return (
          c.matchStatus === "SIMILAR_EXISTING" ||
          c.matchStatus === "NEEDS_MANUAL_REVIEW"
        );
      case "NEEDS_URDU":
        return c.reviewStatus === "PENDING" && c.needsUrduReview;
      case "APPROVED":
        return c.reviewStatus === "APPROVED" || c.reviewStatus === "MERGED";
      case "REJECTED":
        return c.reviewStatus === "REJECTED";
      default:
        return true;
    }
  });

  const start = (page - 1) * pageSize;
  const paginated = filtered.slice(start, start + pageSize);

  return {
    candidates: paginated,
    totalFiltered: filtered.length,
    counts,
    masterComplaints,
    origins,
  };
}

export async function runQuickPrescriberDiscoveryAction() {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const report = await discoverComplaintsFromQuickPrescriber(session.doctor.id);

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "RUN_QUICK_PRESCRIBER_COMPLAINT_DISCOVERY",
    outcome: "SUCCESS",
    metadata: {
      adminEmail: session.doctor.email,
      ...report,
    },
  });

  revalidateComplaintPaths();
  return report;
}

export async function runSourceComplaintDiscoveryAction(sourceId: string) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const cleanId = (sourceId || "").trim();
  if (!cleanId) throw new Error("Invalid sourceId.");

  const report = await discoverComplaintsFromKnowledgeSource({ sourceId: cleanId });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "RUN_SOURCE_COMPLAINT_DISCOVERY",
    outcome: "SUCCESS",
    metadata: {
      adminEmail: session.doctor.email,
      ...report,
    },
  });

  revalidateComplaintPaths();
  return report;
}

export async function updateComplaintCandidateAction(
  rawInput: z.input<typeof updateCandidateSchema>
) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const input = updateCandidateSchema.parse(rawInput);
  const existing = await db.chiefComplaintCandidate.findUnique({
    where: { id: input.candidateId },
  });
  if (!existing) throw new Error("Discovery candidate not found.");

  const masterRecords = await db.chiefComplaint.findMany({
    where: { tenantId: null },
    select: {
      id: true,
      tenantId: true,
      name: true,
      urduName: true,
      category: true,
      subcategory: true,
      synonyms: true,
      urduAliases: true,
      transliteration: true,
      normalizedSearchTerms: true,
      isActive: true,
    },
  });

  const comparison = compareCandidateWithMasterLibrary(
    input.englishName,
    input.proposedUrduName || null,
    masterRecords
  );

  const hasUrdu = Boolean(input.proposedUrduName && input.proposedUrduName.trim().length > 0);
  const normalizedTerms = Array.from(
    new Set(
      [
        normalizeEnglishTerm(input.englishName),
        ...(input.englishAliases || "").split(/[,;]+/).map((s) => normalizeEnglishTerm(s)),
        input.transliteration ? normalizeEnglishTerm(input.transliteration) : "",
        hasUrdu ? normalizeUrduTerm(input.proposedUrduName) : "",
        ...(input.urduAliases || "").split(/[,;/]+/).map((s) => normalizeUrduTerm(s)),
      ].filter(Boolean)
    )
  ).join(" | ");

  const updated = await db.chiefComplaintCandidate.update({
    where: { id: input.candidateId },
    data: {
      englishName: input.englishName,
      proposedUrduName: input.proposedUrduName?.trim() || null,
      englishAliases: input.englishAliases?.trim() || null,
      urduAliases: input.urduAliases?.trim() || null,
      transliteration: input.transliteration?.trim() || null,
      suggestedCategory: input.suggestedCategory,
      suggestedSubcategory: input.suggestedSubcategory?.trim() || null,
      normalizedTerms,
      matchStatus: comparison.matchStatus,
      matchedComplaintId: comparison.matchedComplaintId,
      matchedComplaintName: comparison.matchedComplaintName,
      matchReason: comparison.matchReason,
      needsUrduReview: !hasUrdu,
    },
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "UPDATE_DISCOVERED_COMPLAINT_CANDIDATE",
    outcome: "SUCCESS",
    metadata: {
      candidateId: updated.id,
      englishName: updated.englishName,
      adminEmail: session.doctor.email,
    },
  });

  revalidateComplaintPaths();
  return updated;
}

export async function approveComplaintCandidateAction(input: {
  candidateId: string;
  englishName?: string;
  proposedUrduName?: string | null;
  englishAliases?: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  suggestedCategory?: string;
  suggestedSubcategory?: string | null;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const candidate = await db.chiefComplaintCandidate.findUnique({
    where: { id: input.candidateId },
    include: { source: { select: { id: true, name: true } } },
  });
  if (!candidate) throw new Error("Discovery candidate not found.");

  const englishName = (input.englishName ?? candidate.englishName).trim();
  const urduName = (input.proposedUrduName ?? candidate.proposedUrduName ?? "").trim();
  const category = (input.suggestedCategory ?? candidate.suggestedCategory).trim();
  const subcategory =
    (input.suggestedSubcategory ?? candidate.suggestedSubcategory)?.trim() || null;
  const englishAliases =
    (input.englishAliases ?? candidate.englishAliases)?.trim() || null;
  const urduAliases = (input.urduAliases ?? candidate.urduAliases)?.trim() || null;
  const transliteration =
    (input.transliteration ?? candidate.transliteration)?.trim() || null;

  if (englishName.length < 2) {
    throw new Error("English complaint name must be at least 2 characters.");
  }
  if (!urduName) {
    throw new Error(
      "Accurate Urdu Name is required before approving into the bilingual master library."
    );
  }

  const result = await db.$transaction(async (tx) => {
    const scopeKey = buildMasterScopeKey(englishName);
    const normEng = normalizeEnglishTerm(englishName);
    const normUr = normalizeUrduTerm(urduName);

    const existingMaster = await tx.chiefComplaint.findMany({
      where: { tenantId: null },
    });
    const matched = existingMaster.find(
      (m) =>
        m.scopeKey === scopeKey ||
        normalizeEnglishTerm(m.name) === normEng ||
        (m.urduName && normalizeUrduTerm(m.urduName) === normUr)
    );

    const normalizedSearchTerms = Array.from(
      new Set(
        [
          normEng,
          normUr,
          ...(englishAliases || "").split(/[,;]+/).map((s) => normalizeEnglishTerm(s)),
          ...(urduAliases || "").split(/[,;/]+/).map((s) => normalizeUrduTerm(s)),
          transliteration ? normalizeEnglishTerm(transliteration) : "",
        ].filter(Boolean)
      )
    ).join(" | ");

    let complaintRecord = matched;
    let createdNew = false;

    if (!complaintRecord) {
      const maxOrder = await tx.chiefComplaint.aggregate({
        _max: { displayOrder: true },
      });
      complaintRecord = await tx.chiefComplaint.create({
        data: {
          tenantId: null,
          name: englishName,
          urduName,
          category,
          subcategory,
          synonyms: [englishAliases, urduAliases].filter(Boolean).join(", ") || null,
          urduAliases,
          transliteration,
          normalizedSearchTerms,
          language: "bilingual",
          scopeKey,
          isActive: true,
          displayOrder: (maxOrder._max.displayOrder || 100) + 1,
        },
      });
      createdNew = true;
    }

    const originKey = `${complaintRecord.id}:${candidate.sourceId}:${candidate.pageNumber ?? 0}:${normalizeEnglishTerm(candidate.originalText)}`;
    await tx.chiefComplaintOrigin.upsert({
      where: { originKey },
      create: {
        originKey,
        chiefComplaintId: complaintRecord.id,
        sourceId: candidate.sourceId,
        sourceName: candidate.source.name,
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

    await tx.chiefComplaintCandidate.update({
      where: { id: candidate.id },
      data: {
        englishName,
        proposedUrduName: urduName,
        englishAliases,
        urduAliases,
        transliteration,
        suggestedCategory: category,
        suggestedSubcategory: subcategory,
        needsUrduReview: false,
        reviewStatus: "APPROVED",
        matchedComplaintId: complaintRecord.id,
        matchedComplaintName: complaintRecord.name,
        reviewedBy: session.doctor.id,
        reviewedAt: new Date(),
      },
    });

    return { complaintRecord, createdNew };
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "APPROVE_DISCOVERED_COMPLAINT",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      chiefComplaintId: result.complaintRecord.id,
      englishName,
      urduName,
      createdNew: result.createdNew,
      sourceId: candidate.sourceId,
      pageNumber: candidate.pageNumber,
      adminEmail: session.doctor.email,
    },
  });

  revalidateComplaintPaths();
  return {
    success: true,
    createdNew: result.createdNew,
    complaint: result.complaintRecord,
  };
}

export async function mergeComplaintCandidateAction(input: {
  candidateId: string;
  targetComplaintId: string;
  addAsAlias?: boolean;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const [candidate, target] = await Promise.all([
    db.chiefComplaintCandidate.findUnique({
      where: { id: input.candidateId },
      include: { source: { select: { id: true, name: true } } },
    }),
    db.chiefComplaint.findUnique({
      where: { id: input.targetComplaintId },
    }),
  ]);

  if (!candidate || !target) {
    throw new Error("Candidate or target complaint not found.");
  }

  await db.$transaction(async (tx) => {
    if (input.addAsAlias !== false) {
      const existingSynonyms = (target.synonyms || "")
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const normSet = new Set(existingSynonyms.map((s) => normalizeEnglishTerm(s)));
      if (!normSet.has(normalizeEnglishTerm(candidate.englishName))) {
        existingSynonyms.push(candidate.englishName);
      }
      const existingUrduAliases = (target.urduAliases || "")
        .split(/[,;/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const urSet = new Set(existingUrduAliases.map((s) => normalizeUrduTerm(s)));
      if (
        candidate.proposedUrduName &&
        !urSet.has(normalizeUrduTerm(candidate.proposedUrduName))
      ) {
        existingUrduAliases.push(candidate.proposedUrduName);
      }

      await tx.chiefComplaint.update({
        where: { id: target.id },
        data: {
          synonyms: existingSynonyms.join(", ") || null,
          urduAliases: existingUrduAliases.join(", ") || null,
        },
      });
    }

    const originKey = `${target.id}:${candidate.sourceId}:${candidate.pageNumber ?? 0}:${normalizeEnglishTerm(candidate.originalText)}`;
    await tx.chiefComplaintOrigin.upsert({
      where: { originKey },
      create: {
        originKey,
        chiefComplaintId: target.id,
        sourceId: candidate.sourceId,
        sourceName: candidate.source.name,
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

    await tx.chiefComplaintCandidate.update({
      where: { id: candidate.id },
      data: {
        reviewStatus: "MERGED",
        matchedComplaintId: target.id,
        matchedComplaintName: target.name,
        reviewedBy: session.doctor.id,
        reviewedAt: new Date(),
      },
    });
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "MERGE_DISCOVERED_COMPLAINT",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      targetComplaintId: target.id,
      targetName: target.name,
      adminEmail: session.doctor.email,
    },
  });

  revalidateComplaintPaths();
  return { success: true };
}

export async function rejectComplaintCandidateAction(input: {
  candidateId: string;
  reviewNotes?: string;
}) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const candidate = await db.chiefComplaintCandidate.findUnique({
    where: { id: input.candidateId },
  });
  if (!candidate) throw new Error("Discovery candidate not found.");

  await db.chiefComplaintCandidate.update({
    where: { id: candidate.id },
    data: {
      reviewStatus: "REJECTED",
      reviewedBy: session.doctor.id,
      reviewedAt: new Date(),
      reviewNotes: input.reviewNotes?.trim() || null,
    },
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "REJECT_DISCOVERED_COMPLAINT",
    outcome: "SUCCESS",
    metadata: {
      candidateId: candidate.id,
      englishName: candidate.englishName,
      adminEmail: session.doctor.email,
    },
  });

  revalidateComplaintPaths();
  return { success: true };
}

export async function bulkApproveComplaintCandidatesAction(candidateIds: string[]) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("FORBIDDEN: Cross-origin request rejected.");
  }

  const eligible = await db.chiefComplaintCandidate.findMany({
    where: {
      id: { in: candidateIds },
      reviewStatus: "PENDING",
      matchStatus: "NEW_CANDIDATE",
      needsUrduReview: false,
      proposedUrduName: { not: null },
    },
    select: { id: true, proposedUrduName: true },
  });

  let approvedCount = 0;
  for (const item of eligible) {
    if (!item.proposedUrduName?.trim()) continue;
    await approveComplaintCandidateAction({ candidateId: item.id });
    approvedCount++;
  }

  return { success: true, approvedCount, skippedCount: candidateIds.length - approvedCount };
}
