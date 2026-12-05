import { db } from "./db";
import {
  QUICK_PRESCRIBER_ENTRIES,
  QUICK_PRESCRIBER_SOURCE_ID,
  QUICK_PRESCRIBER_SOURCE_NAME,
} from "./quick-prescriber-data";

export interface QuickPrescriberImportStats {
  entriesCount: number;
  remediesCount: number;
  distinctRemediesCount: number;
  pagesCovered: number[];
  skippedExisting: boolean;
}

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently imports the complete 12-page Quick Prescriber clinical reference
 * dataset without modifying or overwriting any existing Kent Repertory,
 * Medicine, Patient, or Prescription records.
 */
export async function importQuickPrescriberDataset(options?: {
  force?: boolean;
}): Promise<QuickPrescriberImportStats> {
  const existingCount = await db.quickPrescriberEntry.count({
    where: { sourceId: QUICK_PRESCRIBER_SOURCE_ID },
  });

  if (!options?.force && existingCount >= QUICK_PRESCRIBER_ENTRIES.length) {
    const [remediesCount, distinctRows] = await Promise.all([
      db.quickPrescriberRemedy.count(),
      db.quickPrescriberRemedy.findMany({
        select: { remedyName: true },
        distinct: ["remedyName"],
      }),
    ]);

    return {
      entriesCount: existingCount,
      remediesCount,
      distinctRemediesCount: distinctRows.length,
      pagesCovered: Array.from(
        new Set(QUICK_PRESCRIBER_ENTRIES.map((e) => e.sourcePage))
      ).sort((a, b) => a - b),
      skippedExisting: true,
    };
  }

  for (const entry of QUICK_PRESCRIBER_ENTRIES) {
    const upserted = await db.quickPrescriberEntry.upsert({
      where: { entryKey: entry.entryKey },
      update: {
        sourceId: QUICK_PRESCRIBER_SOURCE_ID,
        sourceName: QUICK_PRESCRIBER_SOURCE_NAME,
        sourcePage: entry.sourcePage,
        category: entry.category,
        subcategory: entry.subcategory ?? null,
        symptom: entry.symptom,
        symptomDescription: entry.symptomDescription ?? null,
        originalSourceText: entry.originalSourceText,
        generalNotes: entry.generalNotes ?? null,
        active: true,
      },
      create: {
        entryKey: entry.entryKey,
        sourceId: QUICK_PRESCRIBER_SOURCE_ID,
        sourceName: QUICK_PRESCRIBER_SOURCE_NAME,
        sourcePage: entry.sourcePage,
        category: entry.category,
        subcategory: entry.subcategory ?? null,
        symptom: entry.symptom,
        symptomDescription: entry.symptomDescription ?? null,
        originalSourceText: entry.originalSourceText,
        generalNotes: entry.generalNotes ?? null,
        active: true,
      },
    });

    for (let idx = 0; idx < entry.remedies.length; idx++) {
      const rem = entry.remedies[idx];
      const remedyKey = `${entry.entryKey}-g${rem.combinationGroup ?? 1}-s${rem.sequence ?? idx + 1}-i${idx}`;
      await db.quickPrescriberRemedy.upsert({
        where: { remedyKey },
        update: {
          entryId: upserted.id,
          remedyName: rem.remedyName,
          potency: rem.potency ?? null,
          combinationGroup: rem.combinationGroup ?? 1,
          relationshipType: rem.relationshipType ?? "single",
          sequence: rem.sequence ?? idx + 1,
          administrationNotes: rem.administrationNotes ?? null,
          frequency: rem.frequency ?? null,
          duration: rem.duration ?? null,
          specialInstructions: rem.specialInstructions ?? null,
          needsManualReview: Boolean(rem.needsManualReview),
          reviewNotes: rem.reviewNotes ?? null,
        },
        create: {
          remedyKey,
          entryId: upserted.id,
          remedyName: rem.remedyName,
          potency: rem.potency ?? null,
          combinationGroup: rem.combinationGroup ?? 1,
          relationshipType: rem.relationshipType ?? "single",
          sequence: rem.sequence ?? idx + 1,
          administrationNotes: rem.administrationNotes ?? null,
          frequency: rem.frequency ?? null,
          duration: rem.duration ?? null,
          specialInstructions: rem.specialInstructions ?? null,
          needsManualReview: Boolean(rem.needsManualReview),
          reviewNotes: rem.reviewNotes ?? null,
        },
      });
    }
  }

  const [entriesCount, remediesCount, distinctRows] = await Promise.all([
    db.quickPrescriberEntry.count({
      where: { sourceId: QUICK_PRESCRIBER_SOURCE_ID },
    }),
    db.quickPrescriberRemedy.count(),
    db.quickPrescriberRemedy.findMany({
      select: { remedyName: true },
      distinct: ["remedyName"],
    }),
  ]);

  return {
    entriesCount,
    remediesCount,
    distinctRemediesCount: distinctRows.length,
    pagesCovered: Array.from(
      new Set(QUICK_PRESCRIBER_ENTRIES.map((e) => e.sourcePage))
    ).sort((a, b) => a - b),
    skippedExisting: false,
  };
}

/**
 * Ensures Quick Prescriber reference records are available on first read,
 * deduplicating concurrent requests.
 */
export async function ensureQuickPrescriberSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = importQuickPrescriberDataset()
      .then(() => undefined)
      .catch((err) => {
        seedPromise = null;
        throw err;
      });
  }
  await seedPromise;
}
