import { normalizeEnglishTerm, normalizeUrduTerm } from "./complaint-discovery";

export const COMPARATIVE_ALGORITHM_VERSION = "v1.2";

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

export interface SelectedModalityFactorInput {
  id?: string | null;
  name: string;
  urduName?: string | null;
  category?: string | null;
  isCustom?: boolean;
}

export type EvidenceStrength =
  | "DIRECT"
  | "MODALITY_MATCH"
  | "AGGRAVATION_MATCH"
  | "AMELIORATION_MATCH"
  | "CONCOMITANT_MATCH"
  | "BROAD_ASSOCIATION"
  | "CONTRADICTORY"
  | "MODALITY_CONTRADICTION";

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
  matchedFactor?: string | null;
  modalityDirection?: "AGGRAVATION" | "AMELIORATION" | "CONTRADICTION" | null;
  evidenceStrength: EvidenceStrength;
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
  matchedFactors: string[];
  evidenceStrength: string;
}

export interface EvidenceBreakdownRow {
  dimension: "Symptom" | "Aggravation" | "Amelioration" | "Contradiction";
  factor: string;
  status: "Direct" | "Match" | "Contradiction" | "Neutral";
  evidenceNote: string;
}

export interface RankedRemedyCandidate {
  rank: number;
  remedyName: string;
  canonicalMedicineId?: string | null;
  storedRemedyName?: string;
  nameIncomplete?: boolean;
  nameReviewNote?: string | null;
  correspondenceScore: number;
  matchedSymptoms: string[];
  unmatchedSymptoms: string[];
  matchedAggravatingFactors: string[];
  matchedRelievingFactors: string[];
  modalityMatches: string[];
  concomitantMatches: string[];
  contradictoryEvidence: Array<{
    sourceName: string;
    pageNumber: number | null;
    excerpt: string;
    factor?: string | null;
  }>;
  supportingSources: GroupedSupportingSource[];
  evidenceBreakdown: EvidenceBreakdownRow[];
  potencySummary: string | null;
}

export interface ComparativeAnalysisOutput {
  algorithmVersion: string;
  insufficientEvidence: boolean;
  insufficientReason: string | null;
  sourcesChecked: string[];
  selectedAggravatingFactors: string[];
  selectedRelievingFactors: string[];
  deduplicationStats: {
    rawEvidenceCount: number;
    canonicalEvidenceCount: number;
    duplicatesRemoved: number;
  };
  rankedRemedies: RankedRemedyCandidate[];
}

const STRENGTH_WEIGHTS: Record<EvidenceStrength, number> = {
  DIRECT: 30,
  MODALITY_MATCH: 15,
  AGGRAVATION_MATCH: 15,
  AMELIORATION_MATCH: 15,
  CONCOMITANT_MATCH: 10,
  BROAD_ASSOCIATION: 8,
  CONTRADICTORY: -20,
  MODALITY_CONTRADICTION: -15,
};

const STRENGTH_PRIORITY: Record<EvidenceStrength, number> = {
  DIRECT: 7,
  AGGRAVATION_MATCH: 6,
  AMELIORATION_MATCH: 6,
  MODALITY_MATCH: 5,
  CONCOMITANT_MATCH: 4,
  BROAD_ASSOCIATION: 3,
  MODALITY_CONTRADICTION: 2,
  CONTRADICTORY: 1,
};

/**
 * Bilingual alias dictionary for Aggravating & Relieving Factors.
 * Maps canonical English terms to English aliases & Pakistani Urdu expressions.
 */
const MODALITY_SYNONYMS: ReadonlyArray<ReadonlyArray<string>> = [
  ["after meals", "after eating", "postprandial", "کھانے کے بعد"],
  ["before meals", "empty stomach", "fasting", "کھانے سے پہلے", "خالی پیٹ"],
  ["fatty food", "rich food", "greasy food", "چکنائی والی غذا"],
  ["spicy food", "spices", "مصالحے دار غذا"],
  ["cold drinks", "cold water", "ice cream", "iced drinks", "ٹھنڈے مشروبات", "ٹھنڈا پانی", "آئس کریم"],
  ["warm drinks", "hot drinks", "warm water", "hot tea", "گرم مشروبات", "نیم گرم پانی"],
  ["emotional stress", "stress", "grief", "anger", "anxiety", "ذہنی دباؤ", "غصہ", "غم"],
  ["motion", "movement", "moving", "حرکت", "چلنے پھرنے"],
  ["walking", "walk", "چلنے سے"],
  ["standing", "standing long", "کھڑے رہنے سے"],
  ["sitting", "sitting still", "بیٹھنے سے"],
  ["rest", "lying down", "lying", "repose", "آرام", "لیٹنے سے"],
  ["change of position", "turning", "پہلو بدلنے سے"],
  ["open air", "fresh air", "outdoors", "کھلی ہوا", "تازہ ہوا"],
  ["cold air", "cold wind", "dry cold wind", "draft", "سرد ہوا", "ٹھنڈی ہوا", "خشک سرد ہوا"],
  ["heat", "warmth", "warm applications", "hot applications", "گرمی", "گرم ٹکور"],
  ["morning", "waking", "صبح"],
  ["evening", "twilight", "شام"],
  ["night", "at night", "رات", "رات کو"],
  ["after midnight", "midnight", "آدھی رات کے بعد"],
  ["touch", "slight touch", "چھونے سے"],
  ["pressure", "hard pressure", "firm pressure", "دباؤ", "دبانے سے"],
  ["sunlight", "sun", "exposure to sun", "دھوپ"],
  ["noise", "loud noise", "شور"],
];

/**
 * Resolves a canonical key for a selected modality factor so aliases
 * (e.g. "After eating" vs "After meals") deduplicate to ONE factor.
 */
export function canonicalModalityKey(rawName: string): string {
  const normEng = normalizeEnglishTerm(rawName);
  const normUr = normalizeUrduTerm(rawName);
  for (const grp of MODALITY_SYNONYMS) {
    const matchesEng =
      normEng && grp.some((t) => normalizeEnglishTerm(t) === normEng);
    const matchesUr =
      normUr && grp.some((t) => normalizeUrduTerm(t) === normUr);
    if (matchesEng || matchesUr) {
      return `mod:${normalizeEnglishTerm(grp[0])}`;
    }
  }
  return normEng ? `mod:${normEng}` : `mod:${normUr}`;
}

export function getModalitySearchVariants(factor: SelectedModalityFactorInput): string[] {
  const variants = new Set<string>();
  const normEng = normalizeEnglishTerm(factor.name);
  const normUr = normalizeUrduTerm(factor.urduName || factor.name);
  if (normEng) variants.add(normEng);
  if (normUr) variants.add(normUr);

  for (const grp of MODALITY_SYNONYMS) {
    const matches =
      (normEng && grp.some((t) => normalizeEnglishTerm(t) === normEng)) ||
      (normUr && grp.some((t) => normalizeUrduTerm(t) === normUr));
    if (matches) {
      for (const term of grp) {
        const te = normalizeEnglishTerm(term);
        const tu = normalizeUrduTerm(term);
        if (te) variants.add(te);
        if (tu) variants.add(tu);
      }
    }
  }

  return Array.from(variants);
}

const AGGRAVATION_CUES = [
  "worse",
  "agg",
  "aggravated",
  "aggravation",
  "due to",
  "caused by",
  "triggered by",
  "intensified",
  "شدت",
  "بڑھنا",
  "زیادتی",
];

const AMELIORATION_CUES = [
  "better",
  "amel",
  "ameliorated",
  "amelioration",
  "relieved",
  "relief",
  "soothed",
  "improved",
  "افاقہ",
  "بہتری",
  "سکون",
];

/**
 * Evaluates a published source text against a selected Aggravating or Relieving factor.
 * Returns "MATCH", "CONTRADICTION", or null (neutral — never penalizes absent mentions).
 */
export function evaluateTextAgainstModalityFactor(
  rawSourceText: string,
  factor: SelectedModalityFactorInput,
  expectedDirection: "AGGRAVATION" | "AMELIORATION"
): "MATCH" | "CONTRADICTION" | null {
  const normTextEng = normalizeEnglishTerm(rawSourceText);
  const normTextUr = normalizeUrduTerm(rawSourceText);
  const variants = getModalitySearchVariants(factor);

  const matchedVariant = variants.find((v) => {
    if (!v) return false;
    return normTextEng.includes(v) || normTextUr.includes(v);
  });

  if (!matchedVariant) return null;

  const hasAggCue = AGGRAVATION_CUES.some(
    (c) => normTextEng.includes(c) || normTextUr.includes(c)
  );
  const hasAmelCue = AMELIORATION_CUES.some(
    (c) => normTextEng.includes(c) || normTextUr.includes(c)
  );

  if (expectedDirection === "AGGRAVATION") {
    if (hasAmelCue && !hasAggCue) return "CONTRADICTION";
    return "MATCH";
  } else {
    if (hasAggCue && !hasAmelCue) return "CONTRADICTION";
    if (hasAmelCue) return "MATCH";
    return "MATCH";
  }
}

export function deduplicateModalityFactors(
  factors: readonly SelectedModalityFactorInput[] | undefined
): SelectedModalityFactorInput[] {
  if (!factors || factors.length === 0) return [];
  const seen = new Set<string>();
  const out: SelectedModalityFactorInput[] = [];
  for (const f of factors) {
    const cleanName = (f.name || "").trim();
    if (!cleanName) continue;
    const key = canonicalModalityKey(cleanName);
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ ...f, name: cleanName });
    }
  }
  return out;
}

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
 * Deduplicates raw evidence records BEFORE scoring & ranking.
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
    const factorFp = rec.matchedFactor
      ? canonicalModalityKey(rec.matchedFactor)
      : "";
    const symKey =
      rec.evidenceStrength === "CONTRADICTORY" ||
      rec.evidenceStrength === "MODALITY_CONTRADICTION"
        ? `contra:${factorFp}`
        : `${normalizeEnglishTerm(rec.symptomMatched)}:${factorFp}`;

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
        matchedFactor: existing.matchedFactor || rec.matchedFactor || null,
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
 * Multi-dimensional, explainable Comparative Remedy Ranking engine.
 * Combines:
 * 1. Direct Symptom Correspondence (+30 / +15 / +10 / +8)
 * 2. Aggravating Factor Correspondence (+15 per unique selected factor)
 * 3. Relieving Factor Correspondence (+15 per unique selected factor)
 * 4. Contradictory Evidence (-20 / -15)
 * 5. Independent Source Corroboration (+2 per additional unique book, max +6)
 */
export function rankComparativeRemedyEvidence(
  selectedSymptoms: readonly SelectedSymptomInput[],
  rawEvidenceRecords: readonly RawEvidenceRecord[],
  options?: {
    aggravatingFactors?: readonly SelectedModalityFactorInput[];
    relievingFactors?: readonly SelectedModalityFactorInput[];
  }
): ComparativeAnalysisOutput {
  const cleanSymptoms = selectedSymptoms.filter((s) => s.englishName.trim().length > 0);
  const uniqueAgg = deduplicateModalityFactors(options?.aggravatingFactors);
  const uniqueRel = deduplicateModalityFactors(options?.relievingFactors);

  const evidenceRecords = deduplicateEvidenceRecords(rawEvidenceRecords);

  const sourcesChecked = Array.from(
    new Set(evidenceRecords.map((e) => e.sourceName).filter(Boolean))
  );

  const deduplicationStats = {
    rawEvidenceCount: rawEvidenceRecords.length,
    canonicalEvidenceCount: evidenceRecords.length,
    duplicatesRemoved: Math.max(0, rawEvidenceRecords.length - evidenceRecords.length),
  };

  if (
    (cleanSymptoms.length === 0 && uniqueAgg.length === 0 && uniqueRel.length === 0) ||
    evidenceRecords.length === 0
  ) {
    return {
      algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
      insufficientEvidence: true,
      insufficientReason: "Insufficient source evidence for a reliable ranking.",
      sourcesChecked,
      selectedAggravatingFactors: uniqueAgg.map((f) => f.name),
      selectedRelievingFactors: uniqueRel.map((f) => f.name),
      deduplicationStats,
      rankedRemedies: [],
    };
  }

  const byRemedy = new Map<
    string,
    { displayName: string; records: RawEvidenceRecord[] }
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

  const maxTotal = Math.max(
    1,
    cleanSymptoms.length * 30 + uniqueAgg.length * 15 + uniqueRel.length * 15
  );

  const scored: RankedRemedyCandidate[] = [];

  for (const bucket of byRemedy.values()) {
    const matchedSymSet = new Set<string>();
    const matchedAggMap = new Map<string, string>();
    const matchedRelMap = new Map<string, string>();
    const modalityMatchSet = new Set<string>();
    const concomitantMatchSet = new Set<string>();
    const contradictorySeen = new Set<string>();
    const contradictoryEvidence: RankedRemedyCandidate["contradictoryEvidence"] = [];
    const potencies = new Set<string>();
    const distinctBookKeys = new Set<string>();

    let rawPoints = 0;
    const bestStrengthBySymptom = new Map<string, number>();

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
        matchedFactors: Set<string>;
        bestStrength: EvidenceStrength;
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
          matchedFactors: new Set<string>(),
          bestStrength: rec.evidenceStrength,
        };
        groupedPageMap.set(pageGroupKey, pageCard);
      }

      if (rec.originalExcerpt?.trim()) pageCard.excerpts.add(rec.originalExcerpt.trim());
      if (rec.potency?.trim()) pageCard.potencies.add(rec.potency.trim());
      if (rec.symptomMatched?.trim()) {
        pageCard.matchedSymptoms.add(rec.symptomMatched.trim());
      }
      if (rec.matchedFactor?.trim()) {
        pageCard.matchedFactors.add(rec.matchedFactor.trim());
      }
      if (
        STRENGTH_PRIORITY[rec.evidenceStrength] >
        STRENGTH_PRIORITY[pageCard.bestStrength]
      ) {
        pageCard.bestStrength = rec.evidenceStrength;
      }

      if (
        rec.evidenceStrength === "CONTRADICTORY" ||
        rec.evidenceStrength === "MODALITY_CONTRADICTION"
      ) {
        const contraKey = `${bookKey}|${rec.pageNumber ?? 0}|${normalizeEnglishTerm(rec.originalExcerpt)}|${rec.matchedFactor || ""}`;
        if (!contradictorySeen.has(contraKey)) {
          contradictorySeen.add(contraKey);
          contradictoryEvidence.push({
            sourceName: rec.sourceName,
            pageNumber: rec.pageNumber ?? null,
            excerpt: rec.originalExcerpt,
            factor: rec.matchedFactor || null,
          });
          rawPoints += STRENGTH_WEIGHTS[rec.evidenceStrength];
        }
        continue;
      }

      distinctBookKeys.add(bookKey);

      if (rec.evidenceStrength === "AGGRAVATION_MATCH" && rec.matchedFactor) {
        const fKey = canonicalModalityKey(rec.matchedFactor);
        if (!matchedAggMap.has(fKey)) {
          matchedAggMap.set(fKey, rec.matchedFactor);
          rawPoints += STRENGTH_WEIGHTS.AGGRAVATION_MATCH;
        }
        modalityMatchSet.add(`Worse: ${rec.matchedFactor}`);
        continue;
      }

      if (rec.evidenceStrength === "AMELIORATION_MATCH" && rec.matchedFactor) {
        const fKey = canonicalModalityKey(rec.matchedFactor);
        if (!matchedRelMap.has(fKey)) {
          matchedRelMap.set(fKey, rec.matchedFactor);
          rawPoints += STRENGTH_WEIGHTS.AMELIORATION_MATCH;
        }
        modalityMatchSet.add(`Better: ${rec.matchedFactor}`);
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
      if (pts > prev) bestStrengthBySymptom.set(symKey, pts);
    }

    for (const pts of bestStrengthBySymptom.values()) {
      rawPoints += pts;
    }

    if (
      (matchedSymSet.size > 0 || matchedAggMap.size > 0 || matchedRelMap.size > 0) &&
      distinctBookKeys.size > 1
    ) {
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

    const matchedAggravatingFactors = Array.from(matchedAggMap.values());
    const matchedRelievingFactors = Array.from(matchedRelMap.values());

    // Build transparent Evidence Breakdown for this remedy
    const evidenceBreakdown: EvidenceBreakdownRow[] = [];
    for (const sym of cleanSymptoms) {
      const isMatched = matchedSymptoms.includes(sym.englishName);
      evidenceBreakdown.push({
        dimension: "Symptom",
        factor: sym.englishName,
        status: isMatched ? "Direct" : "Neutral",
        evidenceNote: isMatched
          ? "Source-supported symptom evidence"
          : "Not documented for this remedy",
      });
    }
    for (const agg of uniqueAgg) {
      const k = canonicalModalityKey(agg.name);
      const isMatched = matchedAggMap.has(k);
      const isContra = contradictoryEvidence.some(
        (c) => c.factor && canonicalModalityKey(c.factor) === k
      );
      evidenceBreakdown.push({
        dimension: "Aggravation",
        factor: agg.name,
        status: isContra ? "Contradiction" : isMatched ? "Match" : "Neutral",
        evidenceNote: isContra
          ? "Opposing modality documented in source"
          : isMatched
          ? "Source-supported aggravation match"
          : "Not mentioned in retrieved sources (neutral)",
      });
    }
    for (const rel of uniqueRel) {
      const k = canonicalModalityKey(rel.name);
      const isMatched = matchedRelMap.has(k);
      const isContra = contradictoryEvidence.some(
        (c) => c.factor && canonicalModalityKey(c.factor) === k
      );
      evidenceBreakdown.push({
        dimension: "Amelioration",
        factor: rel.name,
        status: isContra ? "Contradiction" : isMatched ? "Match" : "Neutral",
        evidenceNote: isContra
          ? "Opposing modality documented in source"
          : isMatched
          ? "Source-supported amelioration match"
          : "Not mentioned in retrieved sources (neutral)",
      });
    }

    const supportingSources: GroupedSupportingSource[] = Array.from(
      groupedPageMap.values()
    )
      .map((g) => {
        const excerptList = Array.from(g.excerpts);
        const potencyList = Array.from(g.potencies);
        const symptomList = Array.from(g.matchedSymptoms);
        const factorList = Array.from(g.matchedFactors);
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
          matchedFactors: factorList,
          evidenceStrength: g.bestStrength,
        };
      })
      .sort(
        (a, b) =>
          (STRENGTH_PRIORITY[b.evidenceStrength as EvidenceStrength] || 0) -
            (STRENGTH_PRIORITY[a.evidenceStrength as EvidenceStrength] || 0) ||
          a.sourceName.localeCompare(b.sourceName) ||
          (a.pageNumber ?? 0) - (b.pageNumber ?? 0)
      );

    scored.push({
      rank: 0,
      remedyName: bucket.displayName,
      correspondenceScore,
      matchedSymptoms,
      unmatchedSymptoms,
      matchedAggravatingFactors,
      matchedRelievingFactors,
      modalityMatches: Array.from(modalityMatchSet),
      concomitantMatches: Array.from(concomitantMatchSet),
      contradictoryEvidence,
      supportingSources,
      evidenceBreakdown,
      potencySummary:
        potencies.size > 0 ? Array.from(potencies).join(", ") : null,
    });
  }

  scored.sort(
    (a, b) =>
      b.correspondenceScore - a.correspondenceScore ||
      b.matchedSymptoms.length - a.matchedSymptoms.length ||
      b.matchedAggravatingFactors.length +
        b.matchedRelievingFactors.length -
        (a.matchedAggravatingFactors.length + a.matchedRelievingFactors.length) ||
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
      selectedAggravatingFactors: uniqueAgg.map((f) => f.name),
      selectedRelievingFactors: uniqueRel.map((f) => f.name),
      deduplicationStats,
      rankedRemedies: [],
    };
  }

  return {
    algorithmVersion: COMPARATIVE_ALGORITHM_VERSION,
    insufficientEvidence: false,
    insufficientReason: null,
    sourcesChecked,
    selectedAggravatingFactors: uniqueAgg.map((f) => f.name),
    selectedRelievingFactors: uniqueRel.map((f) => f.name),
    deduplicationStats,
    rankedRemedies: scored.slice(0, 20),
  };
}

export interface CanonicalMedicineRecord {
  id: string;
  name: string;
  latinName?: string | null;
  synonyms?: string | null;
  abbreviation?: string | null;
}

function normalizeNameForLookup(val?: string | null): string {
  return (val || "").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Resolves each ranked remedy strictly against the authoritative Medicine Database
 * without guessing, expanding abbreviations, or merging distinct species.
 * - Exact match on name, latinName, or exact synonym -> canonical Medicine.name
 * - Unique unambiguous full-word prefix (e.g. "Symphytum" -> "Symphytum Officinale" when only 1 exists) -> canonical Medicine.name
 * - Multiple matches (e.g. "Phytolacca" when both decandra & berry exist) or abbreviations/unmatched -> keeps stored name and flags nameIncomplete=true
 */
export function resolveCanonicalRemedyNames(
  analysis: ComparativeAnalysisOutput,
  medicines: readonly CanonicalMedicineRecord[]
): ComparativeAnalysisOutput {
  if (!analysis.rankedRemedies.length || medicines.length === 0) {
    return analysis;
  }

  const exactMap = new Map<string, CanonicalMedicineRecord>();
  const catalogEntries = medicines.map((m) => ({
    med: m,
    normName: normalizeNameForLookup(m.name),
    normLatin: normalizeNameForLookup(m.latinName),
  }));

  for (const entry of catalogEntries) {
    if (entry.normName && !exactMap.has(entry.normName)) {
      exactMap.set(entry.normName, entry.med);
    }
    if (entry.normLatin && !exactMap.has(entry.normLatin)) {
      exactMap.set(entry.normLatin, entry.med);
    }
    if (entry.med.synonyms) {
      const synTokens = entry.med.synonyms.split(/[,;|]+/);
      for (const tok of synTokens) {
        const normSyn = normalizeNameForLookup(tok);
        if (normSyn && !exactMap.has(normSyn)) {
          exactMap.set(normSyn, entry.med);
        }
      }
    }
  }

  const resolvedRemedies = analysis.rankedRemedies.map((candidate) => {
    const rawStored = candidate.remedyName.trim().replace(/\s+/g, " ");
    const normRaw = rawStored.toLowerCase();

    // 1. Exact authoritative match (preserves distinct species like Phytolacca decandra vs Phytolacca berry)
    const exact = exactMap.get(normRaw);
    if (exact) {
      return {
        ...candidate,
        remedyName: exact.name,
        canonicalMedicineId: exact.id,
        storedRemedyName: rawStored,
        nameIncomplete: false,
        nameReviewNote: null,
      };
    }

    // Never guess or auto-expand abbreviations (e.g. "Phyt.", "Puls.")
    const looksAbbreviated = rawStored.endsWith(".") || rawStored.length < 4;
    if (!looksAbbreviated) {
      const prefix = `${normRaw} `;
      const prefixMatches = catalogEntries.filter(
        (e) => e.normName.startsWith(prefix) || e.normLatin.startsWith(prefix)
      );

      if (prefixMatches.length === 1) {
        const uniqueMatch = prefixMatches[0].med;
        return {
          ...candidate,
          remedyName: uniqueMatch.name,
          canonicalMedicineId: uniqueMatch.id,
          storedRemedyName: rawStored,
          nameIncomplete: false,
          nameReviewNote: null,
        };
      }

      if (prefixMatches.length > 1) {
        const candidatesList = prefixMatches.slice(0, 3).map((m) => m.med.name).join(" / ");
        return {
          ...candidate,
          remedyName: rawStored,
          canonicalMedicineId: null,
          storedRemedyName: rawStored,
          nameIncomplete: true,
          nameReviewNote: `Ambiguous short name — matches multiple medicines (${candidatesList}). Verify full name before prescribing.`,
        };
      }
    }

    return {
      ...candidate,
      remedyName: rawStored,
      canonicalMedicineId: null,
      storedRemedyName: rawStored,
      nameIncomplete: true,
      nameReviewNote:
        "Incomplete or unlinked remedy name — verify full canonical name in Medicine Database.",
    };
  });

  return {
    ...analysis,
    rankedRemedies: resolvedRemedies,
  };
}
