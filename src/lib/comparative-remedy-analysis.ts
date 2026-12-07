import { normalizeEnglishTerm } from "./complaint-discovery";

export const COMPARATIVE_ALGORITHM_VERSION = "v1.1";

export interface SelectedSymptomInput {
  id?: string;
  englishName: string;
  urduName?: string | null;
  modalities?: string | null;
  aggravatingFactors?: string | null;
  amelioratingFactors?: string | null;
  concomitantSymptoms?: string | null;
  timeConditions?: string | null;
}

export interface RawEvidenceRecord {
  remedyName: string;
  potency?: string | null;
  sourceId: string;
  sourceName: string;
  edition?: string | null;
  sourceVersionId?: string | null;
  documentId?: string | null;
  knowledgeEntryId?: string | null;
  pageNumber?: number | null;
  originalExcerpt: string;
  symptomMatched: string;
  evidenceStrength:
    | "DIRECT"
    | "MODALITY_MATCH"
    | "CONCOMITANT_MATCH"
    | "BROAD_ASSOCIATION"
    | "CONTRADICTORY";
}

export interface GroupedSupportingSource {
  sourceId: string;
  sourceName: string;
  edition: string | null;
  pageNumber: number | null;
  originalExcerpt: string;
  excerpts: string[];
  potency: string | null;
  potencies: string[];
  symptomMatched: string;
  matchedSymptoms: string[];
  evidenceStrength: string;
}

export interface RankedRemedyCandidate {
  rank: number;
  remedyName: string;
  correspondenceScore: number;
  matchedSymptoms: string[];
  unmatchedSymptoms: string[];
  modalityMatches: string[];
  concomitantMatches: string[];
  contradictoryEvidence: Array<{
    sourceName: string;
    pageNumber: number | null;
    excerpt: string;
  }>;
  supportingSources: GroupedSupportingSource[];
  potencySummary: string | null;
}

export interface ComparativeAnalysisOutput {
  algorithmVersion: string;
  insufficientEvidence: boolean;
  insufficientReason: string | null;
  sourcesChecked: string[];
  deduplicationStats: {
    rawEvidenceCount: number;
    canonicalEvidenceCount: number;
    duplicatesRemoved: number;
  };
  rankedRemedies: RankedRemedyCandidate[];
}

const STRENGTH_WEIGHTS: Record<RawEvidenceRecord["evidenceStrength"], number> = {
  DIRECT: 30,
  MODALITY_MATCH: 15,
  CONCOMITANT_MATCH: 10,
  BROAD_ASSOCIATION: 8,
  CONTRADICTORY: -20,
};

const STRENGTH_PRIORITY: Record<RawEvidenceRecord["evidenceStrength"], number> = {
  DIRECT: 5,
  MODALITY_MATCH: 4,
  CONCOMITANT_MATCH: 3,
  BROAD_ASSOCIATION: 2,
  CONTRADICTORY: 1,
};

/**
 * Canonical book identity so e.g. QuickPrescriberEntry ("QUICK_PRESCRIBER")
 * and KnowledgeSource ("Quick Prescriber") resolve to ONE canonical book key.
 */
export function canonicalSourceKey(sourceId: string, sourceName: string): string {
  const normName = normalizeEnglishTerm(sourceName);
  if (sourceId === "QUICK_PRESCRIBER" || normName === "quick prescriber") {
    return "book:quick-prescriber";
  }
  if (sourceId === "kent-repertory" || normName === "kent repertory") {
    return "book:kent-repertory";
  }
  return sourceId ? `id:${sourceId}` : `name:${normName}`;
}

/**
 * Deduplicates raw evidence records BEFORE scoring & ranking:
 * - Same (remedy, canonicalBook, edition, page, excerptFingerprint, symptomMatched) collapses to 1 unit.
 * - Same (remedy, canonicalBook, edition, page, excerptFingerprint) across CONTRADICTORY collapses to 1 unit.
 * - Retains the strongest evidence classification and preserves potency if present on any copy.
 */
export function deduplicateEvidenceRecords(
  records: readonly RawEvidenceRecord[]
): RawEvidenceRecord[] {
  const dedupedMap = new Map<string, RawEvidenceRecord>();

  for (const rec of records) {
    const cleanRemedy = rec.remedyName.trim().replace(/\s+/g, " ");
    if (!cleanRemedy) continue;

    const bookKey = canonicalSourceKey(rec.sourceId, rec.sourceName);
    const editionKey = normalizeEnglishTerm(rec.edition || "");
    const pageKey = rec.pageNumber ?? 0;
    const excerptFp = normalizeEnglishTerm(rec.originalExcerpt);
    const symKey =
      rec.evidenceStrength === "CONTRADICTORY"
        ? "contradictory"
        : normalizeEnglishTerm(rec.symptomMatched);

    // Also collapse if same remedy + book + page + excerpt + symptom (even if one came from
    // RemedySymptomEvidence, one from KnowledgeEntry, and one from QuickPrescriberEntry)
    const canonicalKey = `${cleanRemedy.toLowerCase()}|${bookKey}|${editionKey}|${pageKey}|${excerptFp}|${symKey}`;

    const existing = dedupedMap.get(canonicalKey);
    if (!existing) {
      dedupedMap.set(canonicalKey, {
        ...rec,
        remedyName: cleanRemedy,
      });
    } else {
      const keepNewStrength =
        STRENGTH_PRIORITY[rec.evidenceStrength] >
        STRENGTH_PRIORITY[existing.evidenceStrength];
      dedupedMap.set(canonicalKey, {
        ...existing,
        evidenceStrength: keepNewStrength
          ? rec.evidenceStrength
          : existing.evidenceStrength,
        potency: existing.potency?.trim() || rec.potency?.trim() || null,
        sourceId:
          existing.sourceId !== "QUICK_PRESCRIBER"
            ? existing.sourceId
            : rec.sourceId,
      });
    }
  }

  return Array.from(dedupedMap.values());
}

/**
 * Pure, deterministic, explainable multi-book remedy ranking & comparison engine.
 * - Deduplicates evidence BEFORE scoring so repeated DB rows or joins never inflate scores.
 * - Groups supporting source references so each unique (book, edition, page) appears ONCE per remedy.
 * - Combines multiple distinct symptoms/excerpts from the same page inside that single page card.
 */
export function rankComparativeRemedyEvidence(
  selectedSymptoms: readonly SelectedSymptomInput[],
  rawEvidenceRecords: readonly RawEvidenceRecord[]
): ComparativeAnalysisOutput {
  const cleanSymptoms = selectedSymptoms.filter((s) => s.englishName.trim().length > 0);
  const evidenceRecords = deduplicateEvidenceRecords(rawEvidenceRecords);

  const sourcesChecked = Array.from(
    new Set(evidenceRecords.map((e) => e.sourceName).filter(Boolean))
  );

  const deduplicationStats = {
    rawEvidenceCount: rawEvidenceRecords.length,
    canonicalEvidenceCount: evidenceRecords.length,
    duplicatesRemoved: Math.max(0, rawEvidenceRecords.length - evidenceRecords.length),
  };

  if (cleanSymptoms.length === 0 || evidenceRecords.length === 0) {
    return {
      algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
      insufficientEvidence: true,
      insufficientReason: "Insufficient source evidence for a reliable ranking.",
      sourcesChecked,
      deduplicationStats,
      rankedRemedies: [],
    };
  }

  // Group strictly by canonical trimmed remedy name (case-insensitive exact match only)
  const byRemedy = new Map<
    string,
    {
      displayName: string;
      records: RawEvidenceRecord[];
    }
  >();

  for (const ev of evidenceRecords) {
    const key = ev.remedyName.toLowerCase();
    let bucket = byRemedy.get(key);
    if (!bucket) {
      bucket = { displayName: ev.remedyName, records: [] };
      byRemedy.set(key, bucket);
    }
    bucket.records.push(ev);
  }

  const maxPossiblePerSymptom = 30;
  const maxTotal = Math.max(1, cleanSymptoms.length * maxPossiblePerSymptom);

  const scored: RankedRemedyCandidate[] = [];

  for (const bucket of byRemedy.values()) {
    const matchedSymSet = new Set<string>();
    const modalityMatchSet = new Set<string>();
    const concomitantMatchSet = new Set<string>();
    const contradictorySeen = new Set<string>();
    const contradictoryEvidence: RankedRemedyCandidate["contradictoryEvidence"] = [];
    const potencies = new Set<string>();
    const distinctBookKeys = new Set<string>();

    let rawPoints = 0;

    // Track best strength per selected symptom so repeated mentions never inflate score
    const bestStrengthBySymptom = new Map<string, number>();

    // Group supporting references strictly by unique (canonicalBook, edition, pageNumber)
    const groupedPageMap = new Map<
      string,
      {
        sourceId: string;
        sourceName: string;
        edition: string | null;
        pageNumber: number | null;
        excerpts: Set<string>;
        potencies: Set<string>;
        matchedSymptoms: Set<string>;
        bestStrength: RawEvidenceRecord["evidenceStrength"];
      }
    >();

    for (const rec of bucket.records) {
      const bookKey = canonicalSourceKey(rec.sourceId, rec.sourceName);
      if (rec.potency?.trim()) potencies.add(rec.potency.trim());

      const pageGroupKey = `${bookKey}|${normalizeEnglishTerm(rec.edition || "")}|${rec.pageNumber ?? 0}`;
      let pageCard = groupedPageMap.get(pageGroupKey);
      if (!pageCard) {
        pageCard = {
          sourceId: rec.sourceId,
          sourceName: rec.sourceName,
          edition: rec.edition || null,
          pageNumber: rec.pageNumber ?? null,
          excerpts: new Set<string>(),
          potencies: new Set<string>(),
          matchedSymptoms: new Set<string>(),
          bestStrength: rec.evidenceStrength,
        };
        groupedPageMap.set(pageGroupKey, pageCard);
      }

      if (rec.originalExcerpt?.trim()) {
        pageCard.excerpts.add(rec.originalExcerpt.trim());
      }
      if (rec.potency?.trim()) {
        pageCard.potencies.add(rec.potency.trim());
      }
      if (rec.symptomMatched?.trim()) {
        pageCard.matchedSymptoms.add(rec.symptomMatched.trim());
      }
      if (
        STRENGTH_PRIORITY[rec.evidenceStrength] >
        STRENGTH_PRIORITY[pageCard.bestStrength]
      ) {
        pageCard.bestStrength = rec.evidenceStrength;
      }

      if (rec.evidenceStrength === "CONTRADICTORY") {
        const contraKey = `${bookKey}|${rec.pageNumber ?? 0}|${normalizeEnglishTerm(rec.originalExcerpt)}`;
        if (!contradictorySeen.has(contraKey)) {
          contradictorySeen.add(contraKey);
          contradictoryEvidence.push({
            sourceName: rec.sourceName,
            pageNumber: rec.pageNumber ?? null,
            excerpt: rec.originalExcerpt,
          });
          rawPoints += STRENGTH_WEIGHTS.CONTRADICTORY;
        }
        continue;
      }

      distinctBookKeys.add(bookKey);
      const symKey = normalizeEnglishTerm(rec.symptomMatched);
      matchedSymSet.add(rec.symptomMatched);

      if (rec.evidenceStrength === "MODALITY_MATCH") {
        modalityMatchSet.add(rec.symptomMatched);
      } else if (rec.evidenceStrength === "CONCOMITANT_MATCH") {
        concomitantMatchSet.add(rec.symptomMatched);
      }

      const pts = STRENGTH_WEIGHTS[rec.evidenceStrength] || 8;
      const prev = bestStrengthBySymptom.get(symKey) ?? 0;
      if (pts > prev) {
        bestStrengthBySymptom.set(symKey, pts);
      }
    }

    for (const pts of bestStrengthBySymptom.values()) {
      rawPoints += pts;
    }

    // Multi-book corroboration counts ONLY unique canonical books (capped at +6)
    if (matchedSymSet.size > 0 && distinctBookKeys.size > 1) {
      rawPoints += Math.min(6, (distinctBookKeys.size - 1) * 2);
    }

    const matchedSymptoms = cleanSymptoms
      .filter((s) =>
        Array.from(matchedSymSet).some(
          (m) => normalizeEnglishTerm(m) === normalizeEnglishTerm(s.englishName)
        )
      )
      .map((s) => s.englishName);

    const unmatchedSymptoms = cleanSymptoms
      .filter((s) => !matchedSymptoms.includes(s.englishName))
      .map((s) => s.englishName);

    const correspondenceScore = Math.max(
      0,
      Math.min(100, Math.round((rawPoints / maxTotal) * 100))
    );

    const supportingSources: GroupedSupportingSource[] = Array.from(
      groupedPageMap.values()
    )
      .map((g) => {
        const excerptList = Array.from(g.excerpts);
        const potencyList = Array.from(g.potencies);
        const symptomList = Array.from(g.matchedSymptoms);
        return {
          sourceId: g.sourceId,
          sourceName: g.sourceName,
          edition: g.edition,
          pageNumber: g.pageNumber,
          originalExcerpt: excerptList.join(" • "),
          excerpts: excerptList,
          potency: potencyList.length > 0 ? potencyList.join(", ") : null,
          potencies: potencyList,
          symptomMatched: symptomList.join(", "),
          matchedSymptoms: symptomList,
          evidenceStrength: g.bestStrength,
        };
      })
      .sort(
        (a, b) =>
          (STRENGTH_PRIORITY[b.evidenceStrength as RawEvidenceRecord["evidenceStrength"]] || 0) -
            (STRENGTH_PRIORITY[a.evidenceStrength as RawEvidenceRecord["evidenceStrength"]] || 0) ||
          a.sourceName.localeCompare(b.sourceName) ||
          (a.pageNumber ?? 0) - (b.pageNumber ?? 0)
      );

    scored.push({
      rank: 0,
      remedyName: bucket.displayName,
      correspondenceScore,
      matchedSymptoms,
      unmatchedSymptoms,
      modalityMatches: Array.from(modalityMatchSet),
      concomitantMatches: Array.from(concomitantMatchSet),
      contradictoryEvidence,
      supportingSources,
      potencySummary:
        potencies.size > 0 ? Array.from(potencies).join(", ") : null,
    });
  }

  scored.sort(
    (a, b) =>
      b.correspondenceScore - a.correspondenceScore ||
      b.matchedSymptoms.length - a.matchedSymptoms.length ||
      a.remedyName.localeCompare(b.remedyName)
  );

  scored.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  if (scored.length === 0 || scored[0].correspondenceScore <= 0) {
    return {
      algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
      insufficientEvidence: true,
      insufficientReason: "Insufficient source evidence for a reliable ranking.",
      sourcesChecked,
      deduplicationStats,
      rankedRemedies: [],
    };
  }

  return {
    algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
    insufficientEvidence: false,
    insufficientReason: null,
    sourcesChecked,
    deduplicationStats,
    rankedRemedies: scored.slice(0, 20),
  };
}
