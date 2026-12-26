import { db } from "./db";
import { ensureChiefComplaintsSeeded } from "./chief-complaints-seed";
import { syncQuickPrescriberToKnowledgeLibrary } from "./knowledge-library-migration";
import {
  mapSourceCategoryToMasterCategory,
  normalizeEnglishTerm,
  normalizeUrduTerm,
  type MasterComplaintRecord,
} from "./complaint-discovery";
import {
  translateClinicalTermToUrdu,
  validateUrduTranslation,
} from "./urdu-medical-translator";

export type SymptomMatchStatus =
  | "EXACT_EXISTING"
  | "EXISTING_ALIAS"
  | "SIMILAR_EXISTING"
  | "NEW_SYMPTOM"
  | "NEEDS_MANUAL_REVIEW";

export interface MasterSymptomRecord {
  id: string;
  tenantId: string | null;
  englishName: string;
  urduName: string;
  category: string;
  location?: string | null;
  sensation?: string | null;
  modalities?: string | null;
  aggravatingFactors?: string | null;
  amelioratingFactors?: string | null;
  concomitantSymptoms?: string | null;
  timeConditions?: string | null;
  laterality?: string | null;
  englishAliases?: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  normalizedSearchTerms?: string | null;
  isActive: boolean;
}

export interface ParsedSymptomAttributes {
  location: string | null;
  sensation: string | null;
  modalities: string | null;
  aggravatingFactors: string | null;
  amelioratingFactors: string | null;
  concomitantSymptoms: string | null;
  timeConditions: string | null;
  laterality: string | null;
}

export interface SymptomClassificationResult {
  eligible: boolean;
  kind:
    | "DETAILED_CLINICAL_SYMPTOM"
    | "MODALITY_OR_CONCOMITANT"
    | "PATIENT_COMPLAINT_ONLY"
    | "ADMINISTRATION_INSTRUCTION"
    | "REMEDY_INDICATION"
    | "NON_SYMPTOM";
  cleanedEnglishName: string;
  rejectionReason?: string;
}

const LOCATION_KEYWORDS = [
  "head",
  "forehead",
  "occiput",
  "temple",
  "temples",
  "eye",
  "eyes",
  "ear",
  "ears",
  "nose",
  "throat",
  "chest",
  "stomach",
  "abdomen",
  "back",
  "neck",
  "shoulder",
  "knee",
  "heel",
  "soles",
  "legs",
  "hands",
  "finger",
  "lips",
  "gums",
  "tooth",
  "bladder",
  "kidney",
  "uterus",
  "breast",
];

const SENSATION_KEYWORDS = [
  "burning",
  "throbbing",
  "bursting",
  "stitching",
  "cutting",
  "tearing",
  "cramping",
  "aching",
  "heavy",
  "sore",
  "hard",
  "swollen",
  "crushed",
  "stretching",
  "teasing",
  "itching",
  "numbness",
  "dry",
];

const TIME_KEYWORDS = [
  "morning",
  "evening",
  "night",
  "midnight",
  "afternoon",
  "noon",
  "periodic",
  "intermittent",
  "continued",
  "sudden",
  "post surgery",
  "after delivery",
  "on rising",
];

export function parseClinicalSymptomAttributes(
  rawText: string
): ParsedSymptomAttributes {
  const lower = (rawText || "").toLowerCase();

  const locations = LOCATION_KEYWORDS.filter((k) =>
    new RegExp(`\\b${k}\\b`, "i").test(lower)
  );
  const sensations = SENSATION_KEYWORDS.filter((k) =>
    new RegExp(`\\b${k}\\b`, "i").test(lower)
  );
  const times = TIME_KEYWORDS.filter((k) =>
    new RegExp(`\\b${k}\\b`, "i").test(lower)
  );

  let aggravatingFactors: string | null = null;
  const aggMatch = rawText.match(
    /\b(?:worse|agg\.?|aggravated)\s+(?:from|by|in|on|at|after|during)\s+([^.;,]+)/i
  );
  if (aggMatch) aggravatingFactors = aggMatch[1].trim();
  else if (/\bdue to\s+([^.;,]+)/i.test(rawText)) {
    aggravatingFactors = rawText.match(/\bdue to\s+([^.;,]+)/i)?.[1]?.trim() || null;
  }

  let amelioratingFactors: string | null = null;
  const amelMatch = rawText.match(
    /\b(?:better|amel\.?|ameliorated|relieved)\s+(?:from|by|in|on|at|after)\s+([^.;,]+)/i
  );
  if (amelMatch) amelioratingFactors = amelMatch[1].trim();

  let concomitantSymptoms: string | null = null;
  const concMatch = rawText.match(
    /\b(?:associated with|accompanied by|with)\s+([^.;]+)/i
  );
  if (concMatch) concomitantSymptoms = concMatch[1].trim();

  let laterality: string | null = null;
  if (/\bleft\b/i.test(lower)) laterality = "Left";
  else if (/\bright\b/i.test(lower)) laterality = "Right";
  else if (/\bbilateral|both sides\b/i.test(lower)) laterality = "Bilateral";

  const modalities = [
    aggravatingFactors ? `Worse: ${aggravatingFactors}` : "",
    amelioratingFactors ? `Better: ${amelioratingFactors}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  return {
    location: locations.length > 0 ? locations.join(", ") : null,
    sensation: sensations.length > 0 ? sensations.join(", ") : null,
    modalities: modalities || null,
    aggravatingFactors,
    amelioratingFactors,
    concomitantSymptoms,
    timeConditions: times.length > 0 ? times.join(", ") : null,
    laterality,
  };
}

export function classifyClinicalSymptomText(
  rawText: string
): SymptomClassificationResult {
  const cleaned = (rawText || "")
    .replace(/^[\d.\-*•\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || cleaned.length < 3) {
    return {
      eligible: false,
      kind: "NON_SYMPTOM",
      cleanedEnglishName: cleaned,
      rejectionReason: "Too short to be a clinical symptom.",
    };
  }

  const lower = cleaned.toLowerCase();

  // Administration instructions
  if (
    /\b(\d+\s*(c|ch|x|m|lm|q)|drops?|pills?|globules?|tds|bd|od|qid|twice daily|three times|hourly|before meals|after meals|empty stomach)\b/i.test(
      lower
    ) &&
    !/\b(pain|cough|fever|headache|worse|better|ache|burning|itching)\b/i.test(lower)
  ) {
    return {
      eligible: false,
      kind: "ADMINISTRATION_INSTRUCTION",
      cleanedEnglishName: cleaned,
      rejectionReason: "Dosage or administration instruction, not a clinical symptom.",
    };
  }

  // Pure remedy indication note without symptom substance
  if (
    /^(indicated in|remedy for|acts well|specific for|give |prescribe )/i.test(
      lower
    )
  ) {
    return {
      eligible: false,
      kind: "REMEDY_INDICATION",
      cleanedEnglishName: cleaned,
      rejectionReason: "Remedy indication note rather than a clinical symptom.",
    };
  }

  const attrs = parseClinicalSymptomAttributes(cleaned);
  const hasDetail = Boolean(
    attrs.modalities ||
      attrs.concomitantSymptoms ||
      attrs.timeConditions ||
      attrs.sensation ||
      attrs.laterality ||
      cleaned.split(/\s+/).length >= 3 ||
      /[-–,;:]/.test(cleaned)
  );

  // Format cleanly
  const formatted = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  if (
    /^(worse|better|agg\.?|amel\.?|aggravated|ameliorated|relieved)\b/i.test(
      lower
    )
  ) {
    return {
      eligible: true,
      kind: "MODALITY_OR_CONCOMITANT",
      cleanedEnglishName: formatted,
    };
  }

  if (hasDetail) {
    return {
      eligible: true,
      kind: "DETAILED_CLINICAL_SYMPTOM",
      cleanedEnglishName: formatted,
    };
  }

  return {
    eligible: false,
    kind: "PATIENT_COMPLAINT_ONLY",
    cleanedEnglishName: formatted,
    rejectionReason:
      "Concise patient-facing complaint handled by Phase 1 Chief Complaints Library.",
  };
}

const MODALITY_URDU_TOKENS: Record<string, string> = {
  sunlight: "دھوپ",
  sun: "دھوپ",
  noise: "شور",
  pressure: "دباؤ",
  motion: "حرکت",
  rest: "آرام",
  night: "رات",
  morning: "صبح",
  evening: "شام",
  cold: "سردی",
  heat: "گرمی",
  warmth: "گرمائش",
  touch: "چھونے",
  eating: "کھانے",
  fasting: "خالی پیٹ",
  "rising from bed": "بستر سے اٹھنے پر",
  expectoration: "بلغم کا اخراج",
  nausea: "متلی",
  vomiting: "قے",
  pain: "درد",
  acidity: "تیزابیت",
  menopause: "سنِ یاس",
  anaemia: "خون کی کمی",
  anemia: "خون کی کمی",
};

function translateModalityPhraseToUrdu(phrase: string): string {
  const clean = phrase.trim().toLowerCase();
  if (MODALITY_URDU_TOKENS[clean]) return MODALITY_URDU_TOKENS[clean];
  const tr = translateClinicalTermToUrdu({ englishName: phrase });
  return tr.urduName;
}

export function translateClinicalSymptomToUrdu(params: {
  englishName: string;
  rawCategory?: string | null;
  contextText?: string | null;
  attrs?: ParsedSymptomAttributes;
}): {
  urduName: string;
  urduAliases: string | null;
  transliteration: string | null;
  translationSource: string;
  translationMethod: string;
  translationConfidence: number;
  translationStatus: string;
  needsUrduReview: boolean;
  reviewReason: string | null;
} {
  // 1. Check direct clinical dictionary first (handles Quick Prescriber multi-word entries)
  const direct = translateClinicalTermToUrdu({
    englishName: params.englishName,
    rawCategory: params.rawCategory,
    contextText: params.contextText,
  });
  if (
    direct.translationSource === "VERIFIED_DICTIONARY" ||
    direct.translationSource === "CLINICAL_COMPOSER"
  ) {
    return direct;
  }

  // 2. Structured symptom + modality/concomitant Urdu composition
  const attrs = params.attrs || parseClinicalSymptomAttributes(params.englishName);
  const baseMatch = params.englishName.match(
    /^(.+?)\s+(?:worse|better|agg\.?|amel\.?|aggravated|ameliorated|relieved|associated with|accompanied by|extending|on rising)\b/i
  );
  if (baseMatch) {
    const baseEng = baseMatch[1].trim();
    const baseTr = translateClinicalTermToUrdu({
      englishName: baseEng,
      rawCategory: params.rawCategory,
    });
    const parts: string[] = [baseTr.urduName];

    if (attrs.aggravatingFactors) {
      parts.push(`(${translateModalityPhraseToUrdu(attrs.aggravatingFactors)} سے شدت)`);
    }
    if (attrs.amelioratingFactors) {
      parts.push(`(${translateModalityPhraseToUrdu(attrs.amelioratingFactors)} سے افاقہ)`);
    }
    if (attrs.concomitantSymptoms) {
      parts.push(`مع ${translateModalityPhraseToUrdu(attrs.concomitantSymptoms)}`);
    }

    const composed = parts.join(" ");
    if (validateUrduTranslation(composed, params.englishName).valid) {
      return {
        urduName: composed,
        urduAliases: baseTr.urduAliases,
        transliteration: baseTr.transliteration,
        translationSource: "CLINICAL_COMPOSER",
        translationMethod: "composer",
        translationConfidence: 0.9,
        translationStatus: "AUTO_GENERATED",
        needsUrduReview: false,
        reviewReason: null,
      };
    }
  }

  return direct;
}

export function compareSymptomCandidateWithMaster(
  englishName: string,
  urduName: string,
  attrs: ParsedSymptomAttributes,
  masterSymptoms: readonly MasterSymptomRecord[]
): {
  matchStatus: SymptomMatchStatus;
  matchConfidence: number;
  matchedSymptomId: string | null;
  matchedSymptomName: string | null;
  matchReason: string | null;
} {
  const normEng = normalizeEnglishTerm(englishName);
  const normUr = normalizeUrduTerm(urduName);

  for (const m of masterSymptoms) {
    if (normalizeEnglishTerm(m.englishName) === normEng) {
      return {
        matchStatus: "EXACT_EXISTING",
        matchConfidence: 1.0,
        matchedSymptomId: m.id,
        matchedSymptomName: m.englishName,
        matchReason: `Exact match with existing clinical symptom "${m.englishName}".`,
      };
    }
    const aliases = [
      ...(m.englishAliases || "").split(/[,;|]+/),
      ...(m.transliteration || "").split(/[,;|]+/),
    ]
      .map((s) => normalizeEnglishTerm(s))
      .filter(Boolean);
    if (aliases.includes(normEng)) {
      return {
        matchStatus: "EXISTING_ALIAS",
        matchConfidence: 0.96,
        matchedSymptomId: m.id,
        matchedSymptomName: m.englishName,
        matchReason: `Matches existing alias on "${m.englishName}".`,
      };
    }
  }

  // Never merge symptoms that differ in modalities, aggravating/ameliorating factors, time, or laterality!
  for (const m of masterSymptoms) {
    const mAgg = normalizeEnglishTerm(m.aggravatingFactors);
    const cAgg = normalizeEnglishTerm(attrs.aggravatingFactors);
    const mAmel = normalizeEnglishTerm(m.amelioratingFactors);
    const cAmel = normalizeEnglishTerm(attrs.amelioratingFactors);
    const mLat = normalizeEnglishTerm(m.laterality);
    const cLat = normalizeEnglishTerm(attrs.laterality);
    const mTime = normalizeEnglishTerm(m.timeConditions);
    const cTime = normalizeEnglishTerm(attrs.timeConditions);

    if (
      (mAgg !== cAgg && (mAgg || cAgg)) ||
      (mAmel !== cAmel && (mAmel || cAmel)) ||
      (mLat !== cLat && (mLat || cLat)) ||
      (mTime !== cTime && (mTime || cTime))
    ) {
      continue;
    }

    if (normUr && normalizeUrduTerm(m.urduName) === normUr) {
      return {
        matchStatus: "SIMILAR_EXISTING",
        matchConfidence: 0.85,
        matchedSymptomId: m.id,
        matchedSymptomName: m.englishName,
        matchReason: `Same Urdu clinical meaning as "${m.englishName}". Manual review before merging.`,
      };
    }
  }

  return {
    matchStatus: "NEW_SYMPTOM",
    matchConfidence: 0,
    matchedSymptomId: null,
    matchedSymptomName: null,
    matchReason: "No matching record found in Clinical Symptoms Library.",
  };
}

export function findMatchingMasterComplaint(
  englishName: string,
  masterComplaints: readonly MasterComplaintRecord[]
): { id: string; name: string } | null {
  const norm = normalizeEnglishTerm(englishName);
  let best: { id: string; name: string; len: number } | null = null;
  for (const c of masterComplaints) {
    const cn = normalizeEnglishTerm(c.name);
    if (!cn) continue;
    if (norm === cn || norm.startsWith(`${cn} `) || norm.includes(` ${cn} `)) {
      if (!best || cn.length > best.len) {
        best = { id: c.id, name: c.name, len: cn.length };
      }
    }
  }
  return best ? { id: best.id, name: best.name } : null;
}

export interface SymptomDiscoveryReport {
  sourceId: string;
  sourceName: string;
  totalEntriesAnalyzed: number;
  newChiefComplaintCandidates: number;
  existingComplaintMatches: number;
  newClinicalSymptomCandidates: number;
  existingSymptomMatches: number;
  duplicateCandidates: number;
  ambiguousCandidates: number;
  urduReviewCount: number;
  nonSymptomOrInstructionCount: number;
}

export function buildSymptomScopeKey(englishName: string): string {
  return `global:${normalizeEnglishTerm(englishName).replace(/\s+/g, "-")}`;
}

export async function discoverClinicalSymptomsFromQuickPrescriber(
  actorUserId = "system-symptom-discovery"
): Promise<SymptomDiscoveryReport> {
  await ensureChiefComplaintsSeeded(db);
  const { sourceId, versionId } = await syncQuickPrescriberToKnowledgeLibrary(actorUserId);

  const [qpEntries, masterComplaints, masterSymptoms, complaintCandidates] =
    await Promise.all([
      db.quickPrescriberEntry.findMany({
        where: { active: true },
        orderBy: [{ sourcePage: "asc" }, { symptom: "asc" }],
      }),
      db.chiefComplaint.findMany({
        where: { tenantId: null },
        select: {
          id: true,
          tenantId: true,
          name: true,
          urduName: true,
          category: true,
          synonyms: true,
          urduAliases: true,
          transliteration: true,
          normalizedSearchTerms: true,
          isActive: true,
        },
      }),
      db.clinicalSymptom.findMany({ where: { tenantId: null } }),
      db.chiefComplaintCandidate.findMany({
        where: { sourceId },
        select: { workflowStatus: true, matchStatus: true },
      }),
    ]);

  const report: SymptomDiscoveryReport = {
    sourceId,
    sourceName: "Quick Prescriber",
    totalEntriesAnalyzed: qpEntries.length,
    newChiefComplaintCandidates: complaintCandidates.filter(
      (c) => c.workflowStatus === "NEW"
    ).length,
    existingComplaintMatches: complaintCandidates.filter(
      (c) => c.workflowStatus === "AUTO_MATCHED"
    ).length,
    newClinicalSymptomCandidates: 0,
    existingSymptomMatches: 0,
    duplicateCandidates: 0,
    ambiguousCandidates: 0,
    urduReviewCount: 0,
    nonSymptomOrInstructionCount: 0,
  };

  for (const entry of qpEntries) {
    const cls = classifyClinicalSymptomText(entry.symptom);
    if (!cls.eligible) {
      report.nonSymptomOrInstructionCount++;
      continue;
    }

    const candidateKey = `qpsym:${entry.id}`;
    const existing = await db.symptomDiscoveryCandidate.findUnique({
      where: { candidateKey },
    });
    if (
      existing &&
      (existing.translationStatus === "EDITED" || existing.translationStatus === "APPROVED" || existing.reviewStatus === "APPROVED" ||
        existing.reviewStatus === "REJECTED" ||
        existing.workflowStatus === "ADDED" ||
        existing.workflowStatus === "ARCHIVED_REJECTED")
    ) {
      continue;
    }

    const attrs = parseClinicalSymptomAttributes(cls.cleanedEnglishName);
    const linkedComplaint = findMatchingMasterComplaint(
      cls.cleanedEnglishName,
      masterComplaints
    );
    const urdu = translateClinicalSymptomToUrdu({
      englishName: cls.cleanedEnglishName,
      rawCategory: entry.category,
      contextText: entry.originalSourceText,
      attrs,
    });
    const cmp = compareSymptomCandidateWithMaster(
      cls.cleanedEnglishName,
      urdu.urduName,
      attrs,
      masterSymptoms
    );

    const isAutoMatched =
      (cmp.matchStatus === "EXACT_EXISTING" || cmp.matchStatus === "EXISTING_ALIAS") &&
      Boolean(cmp.matchedSymptomId);
    const isSimilarOrAmbiguous =
      cmp.matchStatus === "SIMILAR_EXISTING" ||
      cmp.matchStatus === "NEEDS_MANUAL_REVIEW" ||
      urdu.needsUrduReview;

    const workflowStatus = isAutoMatched
      ? "AUTO_MATCHED"
      : isSimilarOrAmbiguous
      ? "NEEDS_REVIEW"
      : "NEW";

    const suggestedCategory = mapSourceCategoryToMasterCategory(entry.category);
    const normalizedTerms = Array.from(
      new Set(
        [
          normalizeEnglishTerm(cls.cleanedEnglishName),
          normalizeUrduTerm(urdu.urduName),
          ...(urdu.urduAliases || "")
            .split(/[,;/]+/)
            .map((s) => normalizeUrduTerm(s)),
          urdu.transliteration || "",
        ].filter(Boolean)
      )
    ).join(" | ");

    await db.symptomDiscoveryCandidate.upsert({
      where: { candidateKey },
      create: {
        candidateKey,
        sourceId,
        sourceVersionId: versionId,
        pageNumber: entry.sourcePage,
        quickPrescriberEntryId: entry.id,
        originalText: entry.originalSourceText,
        extractedCategory: entry.category,
        extractedSubcategory: entry.subcategory,
        englishName: cls.cleanedEnglishName,
        proposedUrduName: urdu.urduName,
        linkedComplaintId: linkedComplaint?.id || null,
        linkedComplaintName: linkedComplaint?.name || null,
        ...attrs,
        englishAliases: urdu.transliteration,
        urduAliases: urdu.urduAliases,
        transliteration: urdu.transliteration,
        suggestedCategory,
        suggestedSubcategory: entry.subcategory,
        normalizedTerms,
        matchStatus: cmp.matchStatus,
        matchConfidence: cmp.matchConfidence,
        matchedSymptomId: cmp.matchedSymptomId,
        matchedSymptomName: cmp.matchedSymptomName,
        matchReason: cmp.matchReason,
        translationSource: urdu.translationSource,
        translationMethod: urdu.translationMethod,
        translationConfidence: urdu.translationConfidence,
        translationStatus: urdu.translationStatus,
        needsUrduReview: urdu.needsUrduReview,
        workflowStatus,
        reviewReason: isSimilarOrAmbiguous
          ? cmp.matchReason || urdu.reviewReason
          : null,
        reviewStatus: isAutoMatched ? "MERGED" : "PENDING",
      },
      update: {
        pageNumber: entry.sourcePage,
        originalText: entry.originalSourceText,
        englishName: cls.cleanedEnglishName,
        proposedUrduName: urdu.urduName,
        linkedComplaintId: linkedComplaint?.id || null,
        linkedComplaintName: linkedComplaint?.name || null,
        ...attrs,
        suggestedCategory,
        normalizedTerms,
        matchStatus: cmp.matchStatus,
        matchConfidence: cmp.matchConfidence,
        matchedSymptomId: cmp.matchedSymptomId,
        matchedSymptomName: cmp.matchedSymptomName,
        matchReason: cmp.matchReason,
        translationSource: urdu.translationSource,
        translationMethod: urdu.translationMethod,
        translationConfidence: urdu.translationConfidence,
        translationStatus: urdu.translationStatus,
        needsUrduReview: urdu.needsUrduReview,
        workflowStatus,
        reviewReason: isSimilarOrAmbiguous
          ? cmp.matchReason || urdu.reviewReason
          : null,
        reviewStatus: isAutoMatched ? "MERGED" : "PENDING",
      },
    });

    if (isAutoMatched) {
      report.existingSymptomMatches++;
      report.duplicateCandidates++;
    } else if (isSimilarOrAmbiguous) {
      report.ambiguousCandidates++;
    } else {
      report.newClinicalSymptomCandidates++;
    }
    if (urdu.needsUrduReview) report.urduReviewCount++;
  }

  return report;
}

export async function discoverClinicalSymptomsFromKnowledgeSource(params: {
  sourceId: string;
  versionId?: string | null;
  documentId?: string | null;
  edition?: string | null;
}): Promise<SymptomDiscoveryReport> {
  await ensureChiefComplaintsSeeded(db);

  const source = await db.knowledgeSource.findUnique({
    where: { id: params.sourceId },
    select: { id: true, name: true, slug: true, edition: true },
  });
  if (!source) throw new Error("Knowledge source not found.");

  if (source.slug === "quick-prescriber") {
    return discoverClinicalSymptomsFromQuickPrescriber();
  }

  const [entries, masterComplaints, masterSymptoms] = await Promise.all([
    db.knowledgeEntry.findMany({
      where: {
        sourceId: params.sourceId,
        ...(params.versionId ? { versionId: params.versionId } : {}),
      },
      orderBy: [{ sourcePage: "asc" }, { symptom: "asc" }],
    }),
    db.chiefComplaint.findMany({
      where: { tenantId: null },
      select: {
        id: true,
        tenantId: true,
        name: true,
        urduName: true,
        category: true,
        synonyms: true,
        urduAliases: true,
        transliteration: true,
        normalizedSearchTerms: true,
        isActive: true,
      },
    }),
    db.clinicalSymptom.findMany({ where: { tenantId: null } }),
  ]);

  const report: SymptomDiscoveryReport = {
    sourceId: source.id,
    sourceName: source.name,
    totalEntriesAnalyzed: entries.length,
    newChiefComplaintCandidates: 0,
    existingComplaintMatches: 0,
    newClinicalSymptomCandidates: 0,
    existingSymptomMatches: 0,
    duplicateCandidates: 0,
    ambiguousCandidates: 0,
    urduReviewCount: 0,
    nonSymptomOrInstructionCount: 0,
  };

  for (const entry of entries) {
    const cls = classifyClinicalSymptomText(entry.symptom);
    if (!cls.eligible) {
      report.nonSymptomOrInstructionCount++;
      continue;
    }

    const normTerm = normalizeEnglishTerm(cls.cleanedEnglishName);
    const candidateKey = `klsym:${source.id}:${normTerm}`;
    const existing = await db.symptomDiscoveryCandidate.findUnique({
      where: { candidateKey },
    });
    if (
      existing &&
      (existing.translationStatus === "EDITED" || existing.translationStatus === "APPROVED" || existing.reviewStatus === "APPROVED" ||
        existing.reviewStatus === "REJECTED" ||
        existing.workflowStatus === "ADDED" ||
        existing.workflowStatus === "ARCHIVED_REJECTED")
    ) {
      continue;
    }

    const attrs = parseClinicalSymptomAttributes(cls.cleanedEnglishName);
    const linkedComplaint = findMatchingMasterComplaint(
      cls.cleanedEnglishName,
      masterComplaints
    );
    const urdu = translateClinicalSymptomToUrdu({
      englishName: cls.cleanedEnglishName,
      rawCategory: entry.categoryName,
      contextText: entry.originalText,
      attrs,
    });
    const cmp = compareSymptomCandidateWithMaster(
      cls.cleanedEnglishName,
      urdu.urduName,
      attrs,
      masterSymptoms
    );

    const isAutoMatched =
      (cmp.matchStatus === "EXACT_EXISTING" || cmp.matchStatus === "EXISTING_ALIAS") &&
      Boolean(cmp.matchedSymptomId);
    const isSimilarOrAmbiguous =
      cmp.matchStatus === "SIMILAR_EXISTING" ||
      cmp.matchStatus === "NEEDS_MANUAL_REVIEW" ||
      urdu.needsUrduReview;

    const workflowStatus = isAutoMatched
      ? "AUTO_MATCHED"
      : isSimilarOrAmbiguous
      ? "NEEDS_REVIEW"
      : "NEW";

    const suggestedCategory = mapSourceCategoryToMasterCategory(entry.categoryName);
    const normalizedTerms = Array.from(
      new Set(
        [
          normTerm,
          normalizeUrduTerm(urdu.urduName),
          ...(urdu.urduAliases || "")
            .split(/[,;/]+/)
            .map((s) => normalizeUrduTerm(s)),
          urdu.transliteration || "",
        ].filter(Boolean)
      )
    ).join(" | ");

    await db.symptomDiscoveryCandidate.upsert({
      where: { candidateKey },
      create: {
        candidateKey,
        sourceId: source.id,
        sourceVersionId: entry.versionId,
        documentId: params.documentId || null,
        edition: params.edition || source.edition || null,
        pageNumber: entry.sourcePage,
        knowledgeEntryId: entry.id,
        originalText: entry.originalText || entry.symptom,
        extractedCategory: entry.categoryName,
        extractedSubcategory: entry.subcategory,
        englishName: cls.cleanedEnglishName,
        proposedUrduName: urdu.urduName,
        linkedComplaintId: linkedComplaint?.id || null,
        linkedComplaintName: linkedComplaint?.name || null,
        ...attrs,
        englishAliases: urdu.transliteration,
        urduAliases: urdu.urduAliases,
        transliteration: urdu.transliteration,
        suggestedCategory,
        suggestedSubcategory: entry.subcategory,
        normalizedTerms,
        matchStatus: cmp.matchStatus,
        matchConfidence: cmp.matchConfidence,
        matchedSymptomId: cmp.matchedSymptomId,
        matchedSymptomName: cmp.matchedSymptomName,
        matchReason: cmp.matchReason,
        translationSource: urdu.translationSource,
        translationMethod: urdu.translationMethod,
        translationConfidence: urdu.translationConfidence,
        translationStatus: urdu.translationStatus,
        needsUrduReview: urdu.needsUrduReview,
        workflowStatus,
        reviewReason: isSimilarOrAmbiguous
          ? cmp.matchReason || urdu.reviewReason
          : null,
        reviewStatus: isAutoMatched ? "MERGED" : "PENDING",
      },
      update: {
        sourceVersionId: entry.versionId,
        documentId: params.documentId || null,
        edition: params.edition || source.edition || null,
        pageNumber: entry.sourcePage,
        originalText: entry.originalText || entry.symptom,
        englishName: cls.cleanedEnglishName,
        proposedUrduName: urdu.urduName,
        linkedComplaintId: linkedComplaint?.id || null,
        linkedComplaintName: linkedComplaint?.name || null,
        ...attrs,
        suggestedCategory,
        normalizedTerms,
        matchStatus: cmp.matchStatus,
        matchConfidence: cmp.matchConfidence,
        matchedSymptomId: cmp.matchedSymptomId,
        matchedSymptomName: cmp.matchedSymptomName,
        matchReason: cmp.matchReason,
        translationSource: urdu.translationSource,
        translationMethod: urdu.translationMethod,
        translationConfidence: urdu.translationConfidence,
        translationStatus: urdu.translationStatus,
        needsUrduReview: urdu.needsUrduReview,
        workflowStatus,
        reviewReason: isSimilarOrAmbiguous
          ? cmp.matchReason || urdu.reviewReason
          : null,
        reviewStatus: isAutoMatched ? "MERGED" : "PENDING",
      },
    });

    if (isAutoMatched) {
      report.existingSymptomMatches++;
      report.duplicateCandidates++;
    } else if (isSimilarOrAmbiguous) {
      report.ambiguousCandidates++;
    } else {
      report.newClinicalSymptomCandidates++;
    }
    if (urdu.needsUrduReview) report.urduReviewCount++;
  }

  return report;
}
