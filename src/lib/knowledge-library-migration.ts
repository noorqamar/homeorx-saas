import { db } from "./db";
import { ensureQuickPrescriberSeeded } from "./quick-prescriber-import";
import {
  QUICK_PRESCRIBER_SOURCE_ID,
  QUICK_PRESCRIBER_SOURCE_NAME,
} from "./quick-prescriber-data";

export function slugifyKnowledgeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

let baselineSyncPromise: Promise<void> | null = null;

/**
 * Non-destructive, idempotent migration of existing QuickPrescriberEntry and
 * QuickPrescriberRemedy records into the Universal Knowledge Library
 * (KnowledgeSource / KnowledgeSourceVersion / KnowledgeEntry / KnowledgeRemedy).
 * Never duplicates or deletes existing QuickPrescriber records.
 */
export async function syncQuickPrescriberToKnowledgeLibrary(
  actorUserId = "system-migration"
): Promise<{
  sourceId: string;
  versionId: string;
  entriesSynced: number;
  remediesSynced: number;
  skippedExisting: boolean;
}> {
  await ensureQuickPrescriberSeeded();

  const qpEntries = await db.quickPrescriberEntry.findMany({
    where: { active: true },
    include: {
      remedies: {
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { category: "asc" }, { symptom: "asc" }],
  });

  const source = await db.knowledgeSource.upsert({
    where: { slug: "quick-prescriber" },
    update: {
      name: QUICK_PRESCRIBER_SOURCE_NAME,
      sourceType: QUICK_PRESCRIBER_SOURCE_ID,
    },
    create: {
      slug: "quick-prescriber",
      name: QUICK_PRESCRIBER_SOURCE_NAME,
      sourceType: QUICK_PRESCRIBER_SOURCE_ID,
      title: "Quick Prescriber",
      language: "English",
      description:
        "Concise homoeopathic clinical quick-reference guide organized by ailments, emergencies, and body systems.",
      category: "Clinical Quick Reference",
      status: "PUBLISHED",
      copyrightStatus: "INTERNAL_REFERENCE_VERIFIED",
      copyrightDeclared: true,
      createdBy: actorUserId,
    },
  });

  const version = await db.knowledgeSourceVersion.upsert({
    where: {
      sourceId_versionNumber: {
        sourceId: source.id,
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      sourceId: source.id,
      versionNumber: 1,
      edition: "1st Imported Edition",
      changeSummary: "Non-destructive migration from Quick Prescriber clinical reference",
      status: "PUBLISHED",
      uploadedBy: actorUserId,
      publishedAt: new Date(),
    },
  });

  if (source.activeVersionId !== version.id) {
    await db.knowledgeSource.update({
      where: { id: source.id },
      data: { activeVersionId: version.id, status: "PUBLISHED" },
    });
  }

  const existingSyncedCount = await db.knowledgeEntry.count({
    where: { sourceId: source.id, versionId: version.id },
  });

  if (existingSyncedCount >= qpEntries.length && qpEntries.length > 0) {
    const existingRemediesCount = await db.knowledgeEntryRemedy.count({
      where: { entry: { sourceId: source.id, versionId: version.id } },
    });
    return {
      sourceId: source.id,
      versionId: version.id,
      entriesSynced: existingSyncedCount,
      remediesSynced: existingRemediesCount,
      skippedExisting: true,
    };
  }

  const categoryIdCache = new Map<string, string>();
  const remedyIdCache = new Map<string, string>();
  let remediesSynced = 0;

  for (const qp of qpEntries) {
    const catSlug = slugifyKnowledgeText(qp.category) || "general";
    let categoryId = categoryIdCache.get(catSlug);
    if (!categoryId) {
      const cat = await db.knowledgeCategory.upsert({
        where: { sourceId_slug: { sourceId: source.id, slug: catSlug } },
        update: { name: qp.category },
        create: {
          sourceId: source.id,
          name: qp.category,
          slug: catSlug,
        },
      });
      categoryId = cat.id;
      categoryIdCache.set(catSlug, categoryId);
    }

    const entry = await db.knowledgeEntry.upsert({
      where: { entryKey: qp.entryKey },
      update: {
        sourceId: source.id,
        versionId: version.id,
        categoryId,
        categoryName: qp.category,
        subcategory: qp.subcategory,
        title: qp.symptom,
        symptom: qp.symptom,
        description: qp.symptomDescription,
        originalText: qp.originalSourceText,
        sourcePage: qp.sourcePage,
        verificationStatus: "APPROVED",
      },
      create: {
        entryKey: qp.entryKey,
        sourceId: source.id,
        versionId: version.id,
        categoryId,
        categoryName: qp.category,
        subcategory: qp.subcategory,
        entryType: "SYMPTOM_REMEDY",
        title: qp.symptom,
        symptom: qp.symptom,
        description: qp.symptomDescription,
        originalText: qp.originalSourceText,
        sourcePage: qp.sourcePage,
        verificationStatus: "APPROVED",
        needsManualReview: qp.remedies.some((r) => r.needsManualReview),
      },
    });

    const existingJoinCount = await db.knowledgeEntryRemedy.count({
      where: { entryId: entry.id },
    });

    if (existingJoinCount === 0 && qp.remedies.length > 0) {
      for (const rem of qp.remedies) {
        const normName = rem.remedyName.trim().toLowerCase();
        let remedyId = remedyIdCache.get(normName);
        if (!remedyId) {
          const kr = await db.knowledgeRemedy.upsert({
            where: { normalizedName: normName },
            update: {},
            create: {
              normalizedName: normName,
              originalName: rem.remedyName.trim(),
            },
          });
          remedyId = kr.id;
          remedyIdCache.set(normName, remedyId);
        }

        await db.knowledgeEntryRemedy.create({
          data: {
            entryId: entry.id,
            remedyId,
            potency: rem.potency,
            combinationGroup: rem.combinationGroup,
            relationshipType: rem.relationshipType,
            sequence: rem.sequence,
            administrationNotes: rem.administrationNotes,
            frequency: rem.frequency,
            duration: rem.duration,
            specialInstructions: rem.specialInstructions,
            needsManualReview: rem.needsManualReview,
            reviewNotes: rem.reviewNotes,
          },
        });
        remediesSynced++;
      }
    } else {
      remediesSynced += existingJoinCount;
    }
  }

  await db.knowledgeAuditLog.create({
    data: {
      sourceId: source.id,
      userId: actorUserId,
      action: "MIGRATE_QUICK_PRESCRIBER",
      newValue: JSON.stringify({
        entriesSynced: qpEntries.length,
        remediesSynced,
        versionId: version.id,
      }),
    },
  });

  return {
    sourceId: source.id,
    versionId: version.id,
    entriesSynced: qpEntries.length,
    remediesSynced,
    skippedExisting: false,
  };
}

export async function ensureKnowledgeLibraryBaseline(): Promise<void> {
  if (!baselineSyncPromise) {
    baselineSyncPromise = syncQuickPrescriberToKnowledgeLibrary()
      .then(() => undefined)
      .catch((err) => {
        baselineSyncPromise = null;
        throw err;
      });
  }
  await baselineSyncPromise;
}
