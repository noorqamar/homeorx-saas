import { normalizeEnglishTerm } from "./complaint-discovery";

export const COMPARATIVE_ALGORITHM_VERSION = "v1.0";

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
  supportingSources: Array<{
    sourceId: string;
    sourceName: string;
    edition: string | null;
    pageNumber: number | null;
    originalExcerpt: string;
    potency: string | null;
    symptomMatched: string;
    evidenceStrength: string;
  }>;
  potencySummary: string | null;
}

export interface ComparativeAnalysisOutput {
  algorithmVersion: string;
  insufficientEvidence: boolean;
  insufficientReason: string | null;
  sourcesChecked: string[];
  rankedRemedies: RankedRemedyCandidate[];
}

const STRENGTH_WEIGHTS: Record<RawEvidenceRecord["evidenceStrength"], number> = {
  DIRECT: 30,
  MODALITY_MATCH: 15,
  CONCOMITANT_MATCH: 10,
  BROAD_ASSOCIATION: 8,
  CONTRADICTORY: -20,
};

/**
 * Pure, deterministic, explainable multi-book remedy ranking & comparison engine.
 * - Aggregates identical remedy names while preserving every distinct source reference.
 * - Never merges distinct remedy names due to superficial spelling similarity.
 * - Never treats an absent symptom in a book as contradictory evidence.
 * - Never ranks a remedy higher solely due to book count when symptom coverage is weak.
 */
export function rankComparativeRemedyEvidence(
  selectedSymptoms: readonly SelectedSymptomInput[],
  evidenceRecords: readonly RawEvidenceRecord[]
): ComparativeAnalysisOutput {
  const cleanSymptoms = selectedSymptoms.filter((s) => s.englishName.trim().length > 0);
  const sourcesChecked = Array.from(
    new Set(evidenceRecords.map((e) => e.sourceName).filter(Boolean))
  );

  if (cleanSymptoms.length === 0 || evidenceRecords.length === 0) {
    return {
      algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
      insufficientEvidence: true,
      insufficientReason: "Insufficient source evidence for a reliable ranking.",
      sourcesChecked,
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
    const cleanName = ev.remedyName.trim().replace(/\s+/g, " ");
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    let bucket = byRemedy.get(key);
    if (!bucket) {
      bucket = { displayName: cleanName, records: [] };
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
    const contradictoryEvidence: RankedRemedyCandidate["contradictoryEvidence"] = [];
    const potencies = new Set<string>();
    const distinctSourceIds = new Set<string>();

    let rawPoints = 0;

    // Score best match per selected symptom so repeated mentions of the SAME symptom
    // in many books do not inflate score above a remedy that covers MORE symptoms.
    const bestStrengthBySymptom = new Map<string, number>();

    for (const rec of bucket.records) {
      if (rec.potency?.trim()) potencies.add(rec.potency.trim());
      distinctSourceIds.add(rec.sourceId);

      if (rec.evidenceStrength === "CONTRADICTORY") {
        contradictoryEvidence.push({
          sourceName: rec.sourceName,
          pageNumber: rec.pageNumber ?? null,
          excerpt: rec.originalExcerpt,
        });
        rawPoints += STRENGTH_WEIGHTS.CONTRADICTORY;
        continue;
      }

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

    // Small independent-source corroboration bonus (capped at +6) only when >= 1 symptom matched
    if (matchedSymSet.size > 0 && distinctSourceIds.size > 1) {
      rawPoints += Math.min(6, (distinctSourceIds.size - 1) * 2);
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

    scored.push({
      rank: 0,
      remedyName: bucket.displayName,
      correspondenceScore,
      matchedSymptoms,
      unmatchedSymptoms,
      modalityMatches: Array.from(modalityMatchSet),
      concomitantMatches: Array.from(concomitantMatchSet),
      contradictoryEvidence,
      supportingSources: bucket.records.map((r) => ({
        sourceId: r.sourceId,
        sourceName: r.sourceName,
        edition: r.edition || null,
        pageNumber: r.pageNumber ?? null,
        originalExcerpt: r.originalExcerpt,
        potency: r.potency || null,
        symptomMatched: r.symptomMatched,
        evidenceStrength: r.evidenceStrength,
      })),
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
      rankedRemedies: [],
    };
  }

  return {
    algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
    insufficientEvidence: false,
    insufficientReason: null,
    sourcesChecked,
    rankedRemedies: scored.slice(0, 20),
  };
}
