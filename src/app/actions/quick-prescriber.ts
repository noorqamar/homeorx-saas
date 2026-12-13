"use server";

import { db } from "@/lib/db";
import { requireApprovedDoctor, requireSuperAdmin } from "@/lib/rbac";
import {
  ensureQuickPrescriberSeeded,
  importQuickPrescriberDataset,
} from "@/lib/quick-prescriber-import";
import {
  matchComplaintsAgainstQuickPrescriber,
  type MatchableQuickPrescriberEntry,
  type QuickPrescriberSuggestionsResult,
} from "@/lib/quick-prescriber-matching";
import { ensureKnowledgeLibraryBaseline } from "@/lib/knowledge-library-migration";

export interface QuickPrescriberSearchInput {
  query?: string;
  category?: string;
  limit?: number;
}

export async function searchQuickPrescriber(input?: QuickPrescriberSearchInput) {
  await requireApprovedDoctor();
  await ensureQuickPrescriberSeeded();

  const clean = input?.query?.trim() || "";
  const category = input?.category?.trim() || "ALL";
  const take = Math.min(Math.max(input?.limit ?? 150, 1), 200);

  const where: any = { active: true };

  if (category && category !== "ALL") {
    where.category = category;
  }

  if (clean.length > 0) {
    where.OR = [
      { symptom: { contains: clean, mode: "insensitive" } },
      { symptomDescription: { contains: clean, mode: "insensitive" } },
      { category: { contains: clean, mode: "insensitive" } },
      { subcategory: { contains: clean, mode: "insensitive" } },
      { originalSourceText: { contains: clean, mode: "insensitive" } },
      {
        remedies: {
          some: {
            OR: [
              { remedyName: { contains: clean, mode: "insensitive" } },
              { potency: { contains: clean, mode: "insensitive" } },
              { administrationNotes: { contains: clean, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  return db.quickPrescriberEntry.findMany({
    where,
    include: {
      remedies: {
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { category: "asc" }, { symptom: "asc" }],
    take,
  });
}

export async function getQuickPrescriberCategories(): Promise<string[]> {
  await requireApprovedDoctor();
  await ensureQuickPrescriberSeeded();

  const rows = await db.quickPrescriberEntry.findMany({
    where: { active: true },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });

  return rows.map((r) => r.category);
}

export async function adminReimportQuickPrescriber() {
  await requireSuperAdmin();
  return importQuickPrescriberDataset({ force: true });
}

export async function suggestQuickPrescriberForComplaints(
  complaints: string[],
  sourceFilter: string = "ALL"
): Promise<
  QuickPrescriberSuggestionsResult & {
    availableSources?: Array<{ slug: string; name: string }>;
  }
> {
  await requireApprovedDoctor();

  await ensureQuickPrescriberSeeded();
  await ensureKnowledgeLibraryBaseline();

  // Load all PUBLISHED knowledge sources (never unpublished/draft/archived)
  const publishedSources = await db.knowledgeSource.findMany({
    where: { status: "PUBLISHED", activeVersionId: { not: null } },
    select: { id: true, slug: true, name: true, sourceType: true, activeVersionId: true },
    orderBy: { name: "asc" },
  });

  const cleaned = complaints.map((c) => c.trim()).filter((c) => c.length >= 2);
  if (cleaned.length === 0) {
    return {
      perComplaint: [],
      sharedRemedies: [],
      combinedEntries: [],
      hasDirectCombinedEntry: false,
      totalMatches: 0,
      availableSources: publishedSources.map((s) => ({ slug: s.slug, name: s.name })),
    };
  }

  const activeVersionIds = publishedSources
    .filter((s) =>
      sourceFilter === "ALL"
        ? true
        : sourceFilter === "QUICK_PRESCRIBER"
        ? s.sourceType === "QUICK_PRESCRIBER" || s.slug === "quick-prescriber"
        : s.slug === sourceFilter || s.id === sourceFilter
    )
    .map((s) => s.activeVersionId!)
    .filter(Boolean);

  let matchableEntries: MatchableQuickPrescriberEntry[] = [];

  if (activeVersionIds.length > 0 && sourceFilter !== "KENT") {
    const klEntries = await db.knowledgeEntry.findMany({
      where: {
        versionId: { in: activeVersionIds },
        verificationStatus: "APPROVED",
        source: { status: "PUBLISHED" },
      },
      include: {
        source: { select: { slug: true, name: true, sourceType: true } },
        version: { select: { versionNumber: true } },
        remedies: {
          include: { remedy: true },
          orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
        },
      },
      orderBy: [{ sourcePage: "asc" }, { categoryName: "asc" }, { symptom: "asc" }],
    });

    matchableEntries = klEntries.map((e) => ({
      id: e.id,
      entryKey: e.entryKey,
      sourceId: e.source.slug,
      sourceName: `${e.source.name} (v${e.version.versionNumber})`,
      sourcePage: e.sourcePage,
      category: e.categoryName,
      subcategory: e.subcategory,
      symptom: e.symptom,
      symptomDescription: e.description,
      originalSourceText: e.originalText,
      generalNotes: null,
      remedies: e.remedies.map((er) => ({
        id: er.id,
        remedyName: er.remedy.originalName,
        potency: er.potency,
        combinationGroup: er.combinationGroup,
        relationshipType: er.relationshipType,
        sequence: er.sequence,
        administrationNotes: er.administrationNotes,
        frequency: er.frequency,
        duration: er.duration,
        specialInstructions: er.specialInstructions,
        needsManualReview: er.needsManualReview,
        reviewNotes: er.reviewNotes,
      })),
    }));
  }

  // Optionally include Kent Repertory rubrics when ALL or KENT is selected
  if (sourceFilter === "ALL" || sourceFilter === "KENT") {
    const kentRubrics = await db.repertoryRubric.findMany({
      where: { active: true },
      take: 250,
    });
    for (const kr of kentRubrics) {
      const meds = (kr.relatedMedicines || "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
        .slice(0, 8);
      matchableEntries.push({
        id: `kent-${kr.id}`,
        entryKey: `kent-${kr.id}`,
        sourceId: "KENT",
        sourceName: kr.source || "Kent Repertory",
        sourcePage: 1,
        category: kr.section,
        subcategory: null,
        symptom: kr.rubric,
        symptomDescription: null,
        originalSourceText: `${kr.rubric}: ${kr.relatedMedicines || ""}`,
        generalNotes: null,
        remedies: meds.map((m, idx) => ({
          id: `kent-${kr.id}-r-${idx}`,
          remedyName: m.replace(/\(\d+\)/g, "").trim(),
          potency: null,
          combinationGroup: 1,
          relationshipType: "alternative_choice",
          sequence: idx + 1,
          administrationNotes: m.includes("(3)") ? "Grade 3 rubric remedy" : null,
          frequency: null,
          duration: null,
          specialInstructions: null,
          needsManualReview: false,
          reviewNotes: null,
        })),
      });
    }
  }

  const result = matchComplaintsAgainstQuickPrescriber(cleaned, matchableEntries);
  return {
    ...result,
    availableSources: publishedSources.map((s) => ({ slug: s.slug, name: s.name })),
  };
}
