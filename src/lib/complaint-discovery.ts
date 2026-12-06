import { db } from "./db";
import { ensureChiefComplaintsSeeded } from "./chief-complaints-seed";
import { syncQuickPrescriberToKnowledgeLibrary } from "./knowledge-library-migration";
import { buildScopeKey } from "@/data/chief-complaints-library";
import {
  normalizeMedicalEnglish,
  normalizeMedicalUrdu,
  translateClinicalTermToUrdu,
  translateClinicalTermToUrduAsync,
  validateUrduTranslation,
  type TranslationMethod,
  type TranslationSource,
  type TranslationStatus,
} from "./urdu-medical-translator";

export type ComplaintMatchStatus =
  | "EXACT_EXISTING"
  | "ALIAS_EXISTING"
  | "SIMILAR_EXISTING"
  | "NEW_CANDIDATE"
  | "NEEDS_MANUAL_REVIEW";

export type WorkflowStatus =
  | "NEW"
  | "AUTO_MATCHED"
  | "ADDED"
  | "NEEDS_REVIEW"
  | "ARCHIVED_REJECTED";

export interface MasterComplaintRecord {
  id: string;
  tenantId: string | null;
  name: string;
  urduName: string | null;
  category: string;
  subcategory?: string | null;
  synonyms: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  normalizedSearchTerms?: string | null;
  isActive: boolean;
}

export function normalizeEnglishTerm(input?: string | null): string {
  return normalizeMedicalEnglish(input);
}

export function normalizeUrduTerm(input?: string | null): string {
  return normalizeMedicalUrdu(input);
}

const STOP_WORDS = new Set([
  "in",
  "of",
  "the",
  "and",
  "or",
  "with",
  "from",
  "to",
  "on",
  "at",
  "for",
  "due",
  "by",
]);

function tokenizeMeaningful(input: string): string[] {
  return normalizeEnglishTerm(input)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[a.length][b.length];
}

function stringSimilarity(a: string, b: string): number {
  const na = normalizeEnglishTerm(a);
  const nb = normalizeEnglishTerm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  return 1 - levenshtein(na, nb) / maxLen;
}

const VERIFIED_SYNONYM_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["headache", "cephalalgia", "pain in head"],
  ["backache", "back pain", "pain in back", "lumbago"],
  ["abdominal pain", "stomach pain", "stomach ache", "pain in abdomen", "belly ache"],
  ["vomiting", "emesis", "throwing up"],
  ["fever", "pyrexia", "high temperature"],
  ["cold", "coryza", "rhinitis", "runny nose", "cold runny nose"],
  ["itching", "pruritus", "skin itching"],
  ["piles", "hemorrhoids"],
  ["vertigo", "dizziness", "giddiness"],
  ["insomnia", "sleeplessness"],
  ["nosebleed", "epistaxis"],
  ["hair fall", "alopecia", "hair loss", "loss of hair"],
  ["urticaria", "hives", "nettle rash"],
  ["indigestion", "dyspepsia"],
  ["anemia", "low hemoglobin"],
  ["kidney stone", "renal calculi", "renal colic"],
  ["burning urination", "dysuria", "painful urination"],
  ["sore throat", "pharyngitis", "throat pain"],
  ["high blood pressure", "hypertension"],
  ["low blood pressure", "hypotension"],
  ["bedwetting", "enuresis", "nocturnal enuresis"],
  ["boils", "furuncles", "abscess"],
  ["weakness", "debility", "general debility"],
  ["warts", "verruca"],
  ["shortness of breath", "dyspnea", "breathing difficulty"],
];

/**
 * Pairs of clinical qualifiers or core pathology nouns that indicate genuinely
 * different clinical conditions even when surrounding words overlap.
 */
const CLINICAL_DISTINCTION_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["high", "low"],
  ["acute", "chronic"],
  ["dry", "whooping", "productive", "wet"],
  ["left", "right"],
  ["upper", "lower"],
  ["pain", "affection", "affections", "swelling", "bleeding", "burning", "itching", "distension", "ulcer", "infection", "cancer", "paralysis"],
  ["constipation", "diarrhea", "dysentery"],
  ["frequent", "retention", "burning", "blood", "incontinence"],
];

function hasClinicalDistinctionConflict(tokensA: string[], tokensB: string[]): boolean {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  for (const group of CLINICAL_DISTINCTION_GROUPS) {
    const inA = group.filter((g) => setA.has(g));
    const inB = group.filter((g) => setB.has(g));
    if (inA.length > 0 && inB.length > 0) {
      const differs = inA.some((g) => !setB.has(g)) || inB.some((g) => !setA.has(g));
      if (differs) return true;
    }
  }
  return false;
}

export function mapSourceCategoryToMasterCategory(rawCategory?: string | null): string {
  const c = (rawCategory || "").toUpperCase();
  if (c.includes("FEVER") || c.includes("TEMP")) return "Fever and Temperature";
  if (c.includes("HEAD") || c.includes("MIGRAIN")) return "Headache and Migraine";
  if (c.includes("COUGH") || c.includes("THROAT")) return "Cough and Throat";
  if (c.includes("RESPIR") || c.includes("CHEST") || c.includes("LUNG") || c.includes("ASTHMA"))
    return "Respiratory Complaints";
  if (c.includes("VOMIT") || c.includes("NAUSEA")) return "Nausea and Vomiting";
  if (c.includes("CONSTIP") || c.includes("DIARR") || c.includes("STOOL") || c.includes("DYSENT"))
    return "Constipation and Diarrhea";
  if (c.includes("ABDOM") || c.includes("COLIC")) return "Abdominal Pain";
  if (c.includes("GASTR") || c.includes("STOMACH") || c.includes("DIGEST") || c.includes("LIVER"))
    return "Gastrointestinal Complaints";
  if (c.includes("URIN") || c.includes("KIDNEY") || c.includes("RENAL") || c.includes("BLADDER"))
    return "Urinary Complaints";
  if (c.includes("JOINT") || c.includes("BACK") || c.includes("SCIAT")) return "Joint and Back Pain";
  if (c.includes("MUSC") || c.includes("BONE") || c.includes("SPRAIN")) return "Musculoskeletal Complaints";
  if (c.includes("ALLERG") || c.includes("ITCH") || c.includes("URTIC")) return "Allergy and Itching";
  if (c.includes("SKIN") || c.includes("HAIR") || c.includes("DERM")) return "Skin Complaints";
  if (c.includes("SLEEP") || c.includes("INSOMN")) return "Sleep Disorders";
  if (c.includes("MENTAL") || c.includes("MIND") || c.includes("EMOT") || c.includes("ANX"))
    return "Mental and Emotional Symptoms";
  if (c.includes("FEM") || c.includes("WOMEN") || c.includes("GYN") || c.includes("MENS"))
    return "Female Health Complaints";
  if (c.includes("CHILD") || c.includes("PEDIAT")) return "Children's Complaints";
  if (c.includes("EAR") || c.includes("NOSE") || c.includes("ENT") || c.includes("TEETH") || c.includes("TOOTH"))
    return "ENT Complaints";
  if (c.includes("EYE") || c.includes("OPHTH")) return "Eye Complaints";
  if (c.includes("HEART") || c.includes("CARD") || c.includes("BP") || c.includes("BLOOD PRESSURE"))
    return "Cardiovascular Complaints";
  if (c.includes("NERV") || c.includes("NEURO") || c.includes("VERTIGO")) return "Neurological Complaints";
  return "General Symptoms";
}

export interface ClassificationResult {
  eligible: boolean;
  classification:
    | "PATIENT_CHIEF_COMPLAINT"
    | "DETAILED_CLINICAL_SYMPTOM"
    | "MODALITY"
    | "REMEDY_INDICATION"
    | "ADMINISTRATION_INSTRUCTION";
  cleanedEnglishName: string;
  rejectionReason?: string;
}

/**
 * Classifies an extracted symptom/heading string so only clean patient-facing
 * Chief Complaints (Category A) are proposed for the Master Library.
 */
export function classifyComplaintCandidate(rawText: string): ClassificationResult {
  const cleaned = rawText
    .replace(/^[\d.\-*•\s]+/, "")
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || cleaned.length < 3) {
    return {
      eligible: false,
      classification: "DETAILED_CLINICAL_SYMPTOM",
      cleanedEnglishName: cleaned,
      rejectionReason: "Too short to be a clinical chief complaint.",
    };
  }

  const lower = cleaned.toLowerCase();

  // E. Administration instructions
  if (
    /\b(\d+\s*(c|ch|x|m|lm|q)|drops?|pills?|globules?|tds|bd|od|qid|twice daily|three times|hourly|before meals|after meals|empty stomach)\b/i.test(
      lower
    )
  ) {
    return {
      eligible: false,
      classification: "ADMINISTRATION_INSTRUCTION",
      cleanedEnglishName: cleaned,
      rejectionReason: "Contains dosage or administration instructions.",
    };
  }

  // C. Modalities and aggravating/relieving factors
  if (
    /^(worse|better|agg\.?|amel\.?|aggravated|ameliorated|relieved|from|after|before|during)\b/i.test(
      lower
    ) ||
    /\b(worse from|better from|worse in|better in|aggravated by|ameliorated by)\b/i.test(
      lower
    )
  ) {
    return {
      eligible: false,
      classification: "MODALITY",
      cleanedEnglishName: cleaned,
      rejectionReason: "Modality or aggravating/relieving factor, not a primary complaint.",
    };
  }

  // D. Remedy indications
  if (
    /\b(indicated in|remedy for|acts well|specific for|keynote|characteristic of|give |prescribe )\b/i.test(
      lower
    )
  ) {
    return {
      eligible: false,
      classification: "REMEDY_INDICATION",
      cleanedEnglishName: cleaned,
      rejectionReason: "Remedy indication note, not a patient-facing complaint.",
    };
  }

  // B. Overly verbose / detailed clinical sentences
  const wordCount = cleaned.split(/\s+/).length;
  if (
    cleaned.length > 75 ||
    wordCount > 7 ||
    /[.;:]/.test(cleaned) ||
    /\b(patient feels|accompanied by|associated with|especially when|with great)\b/i.test(lower)
  ) {
    return {
      eligible: false,
      classification: "DETAILED_CLINICAL_SYMPTOM",
      cleanedEnglishName: cleaned,
      rejectionReason: "Detailed clinical symptom sentence rather than concise chief complaint.",
    };
  }

  // Title-case nicely while preserving short acronyms (e.g. PCOS, ENT, UTI)
  const formatted = cleaned
    .split(" ")
    .map((w) => {
      if (w.length <= 4 && w === w.toUpperCase() && /^[A-Z]+$/.test(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");

  return {
    eligible: true,
    classification: "PATIENT_CHIEF_COMPLAINT",
    cleanedEnglishName: formatted,
  };
}

export interface DuplicateComparisonResult {
  matchStatus: ComplaintMatchStatus;
  matchConfidence: number;
  autoMatchEligible: boolean;
  matchedComplaintId: string | null;
  matchedComplaintName: string | null;
  matchReason: string | null;
}

export function compareCandidateWithMasterLibrary(
  englishName: string,
  proposedUrduName: string | null,
  masterRecords: readonly MasterComplaintRecord[],
  candidateUrduAliases?: string | null
): DuplicateComparisonResult {
  const normEng = normalizeEnglishTerm(englishName);
  const normUrdu = normalizeUrduTerm(proposedUrduName);
  const candidateUrduAliasSet = new Set(
    (candidateUrduAliases || "")
      .split(/[,;/|]+/)
      .map((s) => normalizeUrduTerm(s))
      .filter(Boolean)
  );
  if (normUrdu) candidateUrduAliasSet.add(normUrdu);
  const candTokens = tokenizeMeaningful(englishName);

  // 1. Exact English or Exact Normalized Urdu match
  for (const m of masterRecords) {
    if (normalizeEnglishTerm(m.name) === normEng && normEng.length > 0) {
      return {
        matchStatus: "EXACT_EXISTING",
        matchConfidence: 1.0,
        autoMatchEligible: true,
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Exact English match with "${m.name}".`,
      };
    }
    const masterNormUrdu = m.urduName ? normalizeUrduTerm(m.urduName) : "";
    if (masterNormUrdu && candidateUrduAliasSet.has(masterNormUrdu)) {
      return {
        matchStatus: "EXACT_EXISTING",
        matchConfidence: 0.99,
        autoMatchEligible: true,
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Exact Urdu match (${m.urduName}) with "${m.name}".`,
      };
    }
  }

  // 2. Alias, Synonym, Urdu Alias, Transliteration, & Verified Synonym Group match
  const candSynonymGroup = VERIFIED_SYNONYM_GROUPS.find((grp) =>
    grp.some((t) => normalizeEnglishTerm(t) === normEng)
  );

  for (const m of masterRecords) {
    const aliasTokens = [
      ...(m.synonyms || "").split(/[,;|]+/),
      ...(m.transliteration || "").split(/[,;|]+/),
      ...(m.normalizedSearchTerms || "").split(/\|+/),
    ]
      .map((s) => normalizeEnglishTerm(s))
      .filter(Boolean);

    if (aliasTokens.includes(normEng)) {
      return {
        matchStatus: "ALIAS_EXISTING",
        matchConfidence: 0.97,
        autoMatchEligible: true,
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Matches existing alias/synonym on "${m.name}".`,
      };
    }

    if (candidateUrduAliasSet.size > 0 && m.urduAliases) {
      const urduAliasTokens = m.urduAliases
        .split(/[,;/|]+/)
        .map((s) => normalizeUrduTerm(s))
        .filter(Boolean);
      if (urduAliasTokens.some((u) => candidateUrduAliasSet.has(u))) {
        return {
          matchStatus: "ALIAS_EXISTING",
          matchConfidence: 0.96,
          autoMatchEligible: true,
          matchedComplaintId: m.id,
          matchedComplaintName: m.name,
          matchReason: `Matches existing Urdu alias on "${m.name}".`,
        };
      }
    }

    if (candSynonymGroup) {
      const masterNorm = normalizeEnglishTerm(m.name);
      const matchesGroup =
        candSynonymGroup.some((t) => normalizeEnglishTerm(t) === masterNorm) ||
        aliasTokens.some((a) =>
          candSynonymGroup.some((t) => normalizeEnglishTerm(t) === a)
        );
      if (matchesGroup) {
        return {
          matchStatus: "ALIAS_EXISTING",
          matchConfidence: 0.96,
          autoMatchEligible: true,
          matchedComplaintId: m.id,
          matchedComplaintName: m.name,
          matchReason: `Verified clinical synonym of "${m.name}".`,
        };
      }
    }
  }

  // 3. Word-order variation (identical meaningful tokens, no clinical distinction conflict) -> auto-group
  let bestSimilar: { record: MasterComplaintRecord; score: number; reason: string } | null =
    null;

  for (const m of masterRecords) {
    const masterTokens = tokenizeMeaningful(m.name);
    if (hasClinicalDistinctionConflict(candTokens, masterTokens)) {
      continue;
    }

    const sameTokenBag =
      candTokens.length > 0 &&
      candTokens.length === masterTokens.length &&
      candTokens.every((t) => masterTokens.includes(t));

    if (sameTokenBag) {
      return {
        matchStatus: "ALIAS_EXISTING",
        matchConfidence: 0.94,
        autoMatchEligible: true,
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Equivalent word-order variation of "${m.name}".`,
      };
    }

    const synPhrases = (m.synonyms || "")
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const phrase of synPhrases) {
      const synTokens = tokenizeMeaningful(phrase);
      if (hasClinicalDistinctionConflict(candTokens, synTokens)) continue;
      const overlap = candTokens.filter((t) => synTokens.includes(t)).length;
      if (
        candTokens.length >= 2 &&
        overlap === candTokens.length &&
        synTokens.length <= candTokens.length + 1
      ) {
        return {
          matchStatus: "SIMILAR_EXISTING",
          matchConfidence: 0.84,
          autoMatchEligible: false,
          matchedComplaintId: m.id,
          matchedComplaintName: m.name,
          matchReason: `Similar phrasing to "${m.name}" alias "${phrase}". Manual review required.`,
        };
      }
    }

    const sim = stringSimilarity(englishName, m.name);
    if (sim >= 0.78 && (!bestSimilar || sim > bestSimilar.score)) {
      bestSimilar = {
        record: m,
        score: sim,
        reason: `High string similarity (${Math.round(sim * 100)}%) with "${m.name}".`,
      };
    } else if (
      candTokens.length >= 2 &&
      masterTokens.length >= 2 &&
      candTokens.filter((t) => masterTokens.includes(t)).length >=
        Math.min(candTokens.length, masterTokens.length) &&
      (!bestSimilar || 0.75 > bestSimilar.score)
    ) {
      bestSimilar = {
        record: m,
        score: 0.75,
        reason: `Overlapping clinical terms with "${m.name}". Manual review required.`,
      };
    }
  }

  if (bestSimilar) {
    return {
      matchStatus: bestSimilar.score >= 0.78 ? "SIMILAR_EXISTING" : "NEEDS_MANUAL_REVIEW",
      matchConfidence: Number(bestSimilar.score.toFixed(2)),
      autoMatchEligible: false,
      matchedComplaintId: bestSimilar.record.id,
      matchedComplaintName: bestSimilar.record.name,
      matchReason: bestSimilar.reason,
    };
  }

  return {
    matchStatus: "NEW_CANDIDATE",
    matchConfidence: 0,
    autoMatchEligible: false,
    matchedComplaintId: null,
    matchedComplaintName: null,
    matchReason: "No matching record found in Chief Complaints master library.",
  };
}

export function resolveProposedBilingualFields(
  englishName: string,
  rawCategory?: string | null,
  options?: {
    contextText?: string | null;
    sourceName?: string | null;
    pageNumber?: number | null;
    existingUrduName?: string | null;
    existingTranslationStatus?: string | null;
    isManuallyEdited?: boolean;
    isManuallyVerified?: boolean;
  }
) {
  const norm = normalizeEnglishTerm(englishName);
  const translated = translateClinicalTermToUrdu({
    englishName,
    rawCategory,
    contextText: options?.contextText,
    sourceName: options?.sourceName,
    pageNumber: options?.pageNumber,
    existingUrduName: options?.existingUrduName,
    existingTranslationStatus: options?.existingTranslationStatus,
    isManuallyEdited: options?.isManuallyEdited,
    isManuallyVerified: options?.isManuallyVerified,
  });

  const suggestedCategory =
    translated.suggestedCategory || mapSourceCategoryToMasterCategory(rawCategory);
  const proposedUrduName = translated.urduName;

  const normalizedTerms = Array.from(
    new Set(
      [
        norm,
        ...(translated.urduAliases
          ? translated.urduAliases.split(/[,;/]+/).map((s) => normalizeUrduTerm(s))
          : []),
        translated.transliteration || "",
        proposedUrduName ? normalizeUrduTerm(proposedUrduName) : "",
      ].filter(Boolean)
    )
  ).join(" | ");

  return {
    proposedUrduName,
    englishAliases: translated.transliteration || null,
    urduAliases: translated.urduAliases || null,
    transliteration: translated.transliteration || null,
    suggestedCategory,
    needsUrduReview: translated.needsUrduReview,
    translationSource: translated.translationSource as TranslationSource,
    translationMethod: translated.translationMethod as TranslationMethod,
    translationConfidence: translated.translationConfidence,
    translationStatus: translated.translationStatus as TranslationStatus,
    reviewReason: translated.reviewReason,
    normalizedTerms,
  };
}

export interface DiscoveryRunReport {
  sourceId: string;
  sourceName: string;
  totalAnalyzed: number;
  eligibleComplaints: number;
  rejectedNonComplaint: number;
  exactMatches: number;
  aliasMatches: number;
  similarMatches: number;
  newCandidates: number;
  autoMatched: number;
  needsUrduReview: number;
  createdCandidates: number;
  skippedAlreadyReviewed: number;
}

/**
 * Links a discovered occurrence to an existing canonical Master ChiefComplaint:
 * - Preserves source book, version, page number, and original wording in ChiefComplaintOrigin.
 * - Appends new English/Urdu aliases and normalized search terms to the canonical record without overwriting existing approved names.
 * - Populates missing urduName on legacy approved records if a verified Urdu translation is available.
 */
async function attachOriginAndEnrichMaster(params: {
  masterId: string;
  sourceId: string;
  sourceName: string;
  sourceVersionId?: string | null;
  documentId?: string | null;
  pageNumber?: number | null;
  originalText: string;
  knowledgeEntryId?: string | null;
  englishName: string;
  proposedUrduName?: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  actorUserId?: string;
  masterRecords: MasterComplaintRecord[];
}) {
  const originKey = `${params.masterId}:${params.sourceId}:${params.pageNumber ?? 0}:${normalizeEnglishTerm(params.originalText)}`;
  await db.chiefComplaintOrigin.upsert({
    where: { originKey },
    create: {
      originKey,
      chiefComplaintId: params.masterId,
      sourceId: params.sourceId,
      sourceName: params.sourceName,
      sourceVersionId: params.sourceVersionId || null,
      documentId: params.documentId || null,
      pageNumber: params.pageNumber ?? null,
      originalText: params.originalText,
      knowledgeEntryId: params.knowledgeEntryId || null,
      approvedBy: params.actorUserId || "auto-discovery",
    },
    update: {
      sourceVersionId: params.sourceVersionId || null,
      documentId: params.documentId || null,
      approvedAt: new Date(),
    },
  });

  const master = await db.chiefComplaint.findUnique({
    where: { id: params.masterId },
  });
  if (!master) return;

  const existingSynList = (master.synonyms || "")
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const synNormSet = new Set(existingSynList.map((s) => normalizeEnglishTerm(s)));
  synNormSet.add(normalizeEnglishTerm(master.name));

  let changed = false;
  if (
    params.englishName.trim() &&
    !synNormSet.has(normalizeEnglishTerm(params.englishName))
  ) {
    existingSynList.push(params.englishName.trim());
    synNormSet.add(normalizeEnglishTerm(params.englishName));
    changed = true;
  }

  const existingUrduAliasList = (master.urduAliases || "")
    .split(/[,;/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const urNormSet = new Set(existingUrduAliasList.map((s) => normalizeUrduTerm(s)));
  if (master.urduName) urNormSet.add(normalizeUrduTerm(master.urduName));

  let nextUrduName = master.urduName;
  if (!nextUrduName?.trim() && params.proposedUrduName?.trim()) {
    nextUrduName = params.proposedUrduName.trim();
    urNormSet.add(normalizeUrduTerm(nextUrduName));
    changed = true;
  } else if (
    params.proposedUrduName?.trim() &&
    !urNormSet.has(normalizeUrduTerm(params.proposedUrduName))
  ) {
    existingUrduAliasList.push(params.proposedUrduName.trim());
    urNormSet.add(normalizeUrduTerm(params.proposedUrduName));
    changed = true;
  }

  for (const extraUrdu of (params.urduAliases || "").split(/[,;/]+/)) {
    const clean = extraUrdu.trim();
    if (clean && !urNormSet.has(normalizeUrduTerm(clean))) {
      existingUrduAliasList.push(clean);
      urNormSet.add(normalizeUrduTerm(clean));
      changed = true;
    }
  }

  if (changed) {
    const mergedSearchTerms = Array.from(
      new Set(
        [
          normalizeEnglishTerm(master.name),
          ...existingSynList.map((s) => normalizeEnglishTerm(s)),
          nextUrduName ? normalizeUrduTerm(nextUrduName) : "",
          ...existingUrduAliasList.map((s) => normalizeUrduTerm(s)),
          master.transliteration ? normalizeEnglishTerm(master.transliteration) : "",
          params.transliteration ? normalizeEnglishTerm(params.transliteration) : "",
        ].filter(Boolean)
      )
    ).join(" | ");

    const updated = await db.chiefComplaint.update({
      where: { id: master.id },
      data: {
        urduName: nextUrduName,
        synonyms: existingSynList.join(", ") || null,
        urduAliases: existingUrduAliasList.join(", ") || null,
        normalizedSearchTerms: mergedSearchTerms || null,
      },
    });

    const idx = params.masterRecords.findIndex((r) => r.id === master.id);
    if (idx !== -1) {
      params.masterRecords[idx] = {
        ...params.masterRecords[idx],
        urduName: updated.urduName,
        synonyms: updated.synonyms,
        urduAliases: updated.urduAliases,
        normalizedSearchTerms: updated.normalizedSearchTerms,
      };
    }
  }
}

async function upsertDiscoveredCandidate(params: {
  candidateKey: string;
  sourceId: string;
  sourceName: string;
  sourceVersionId?: string | null;
  documentId?: string | null;
  pageNumber?: number | null;
  knowledgeEntryId?: string | null;
  quickPrescriberEntryId?: string | null;
  originalText: string;
  extractedCategory?: string | null;
  extractedSubcategory?: string | null;
  englishName: string;
  actorUserId?: string;
  masterRecords: MasterComplaintRecord[];
}): Promise<{
  created: boolean;
  skippedReviewed: boolean;
  matchStatus: ComplaintMatchStatus;
  workflowStatus: WorkflowStatus;
  needsUrduReview: boolean;
}> {
  const existing = await db.chiefComplaintCandidate.findUnique({
    where: { candidateKey: params.candidateKey },
  });

  // Never overwrite candidates that Super Admin already approved or archived
  if (
    existing &&
    (existing.reviewStatus === "APPROVED" ||
      existing.reviewStatus === "REJECTED" ||
      existing.workflowStatus === "ADDED" ||
      existing.workflowStatus === "ARCHIVED_REJECTED")
  ) {
    return {
      created: false,
      skippedReviewed: true,
      matchStatus: existing.matchStatus as ComplaintMatchStatus,
      workflowStatus: existing.workflowStatus as WorkflowStatus,
      needsUrduReview: existing.needsUrduReview,
    };
  }

  const bilingual = resolveProposedBilingualFields(
    params.englishName,
    params.extractedCategory,
    {
      contextText: params.originalText,
      sourceName: params.sourceName,
      pageNumber: params.pageNumber,
      existingUrduName: existing?.proposedUrduName || null,
      existingTranslationStatus: existing?.translationStatus || null,
      isManuallyEdited: existing?.isManuallyEdited || false,
      isManuallyVerified: existing?.isManuallyVerified || false,
    }
  );
  const comparison = compareCandidateWithMasterLibrary(
    params.englishName,
    bilingual.needsUrduReview ? null : bilingual.proposedUrduName,
    params.masterRecords,
    bilingual.needsUrduReview ? null : bilingual.urduAliases
  );

  const isAutoMatched =
    comparison.autoMatchEligible && Boolean(comparison.matchedComplaintId);
  const needsUrdu = !isAutoMatched && bilingual.needsUrduReview;
  const needsSimilarityReview =
    !isAutoMatched &&
    (comparison.matchStatus === "SIMILAR_EXISTING" ||
      comparison.matchStatus === "NEEDS_MANUAL_REVIEW");

  const workflowStatus: WorkflowStatus = isAutoMatched
    ? "AUTO_MATCHED"
    : needsUrdu || needsSimilarityReview
    ? "NEEDS_REVIEW"
    : "NEW";

  const reviewStatus = isAutoMatched ? "MERGED" : "PENDING";
  const reviewReason = isAutoMatched
    ? null
    : needsSimilarityReview
    ? comparison.matchReason
    : needsUrdu
    ? bilingual.reviewReason
    : null;

  await db.chiefComplaintCandidate.upsert({
    where: { candidateKey: params.candidateKey },
    create: {
      candidateKey: params.candidateKey,
      sourceId: params.sourceId,
      sourceVersionId: params.sourceVersionId || null,
      documentId: params.documentId || null,
      pageNumber: params.pageNumber ?? null,
      knowledgeEntryId: params.knowledgeEntryId || null,
      quickPrescriberEntryId: params.quickPrescriberEntryId || null,
      originalText: params.originalText,
      extractedCategory: params.extractedCategory || null,
      extractedSubcategory: params.extractedSubcategory || null,
      englishName: params.englishName,
      proposedUrduName: bilingual.proposedUrduName,
      englishAliases: bilingual.englishAliases,
      urduAliases: bilingual.urduAliases,
      transliteration: bilingual.transliteration,
      suggestedCategory: bilingual.suggestedCategory,
      suggestedSubcategory: params.extractedSubcategory || null,
      normalizedTerms: bilingual.normalizedTerms,
      matchStatus: comparison.matchStatus,
      matchConfidence: comparison.matchConfidence,
      matchedComplaintId: comparison.matchedComplaintId,
      matchedComplaintName: comparison.matchedComplaintName,
      matchReason: comparison.matchReason,
      autoMatchedAt: isAutoMatched ? new Date() : null,
      translationSource: bilingual.translationSource,
      translationMethod: bilingual.translationMethod,
      translationConfidence: bilingual.translationConfidence,
      translationStatus: bilingual.translationStatus,
      lastTranslatedAt: new Date(),
      needsUrduReview: needsUrdu,
      workflowStatus,
      reviewReason,
      reviewStatus,
    },
    update: {
      sourceVersionId: params.sourceVersionId || null,
      documentId: params.documentId || null,
      pageNumber: params.pageNumber ?? null,
      originalText: params.originalText,
      extractedCategory: params.extractedCategory || null,
      extractedSubcategory: params.extractedSubcategory || null,
      englishName: params.englishName,
      proposedUrduName: bilingual.proposedUrduName,
      englishAliases: bilingual.englishAliases,
      urduAliases: bilingual.urduAliases,
      transliteration: bilingual.transliteration,
      suggestedCategory: bilingual.suggestedCategory,
      normalizedTerms: bilingual.normalizedTerms,
      matchStatus: comparison.matchStatus,
      matchConfidence: comparison.matchConfidence,
      matchedComplaintId: comparison.matchedComplaintId,
      matchedComplaintName: comparison.matchedComplaintName,
      matchReason: comparison.matchReason,
      autoMatchedAt: isAutoMatched ? new Date() : null,
      translationSource: bilingual.translationSource,
      translationMethod: bilingual.translationMethod,
      translationConfidence: bilingual.translationConfidence,
      translationStatus: bilingual.translationStatus,
      lastTranslatedAt: new Date(),
      needsUrduReview: needsUrdu,
      workflowStatus,
      reviewReason,
      reviewStatus,
    },
  });

  if (isAutoMatched && comparison.matchedComplaintId) {
    await attachOriginAndEnrichMaster({
      masterId: comparison.matchedComplaintId,
      sourceId: params.sourceId,
      sourceName: params.sourceName,
      sourceVersionId: params.sourceVersionId,
      documentId: params.documentId,
      pageNumber: params.pageNumber,
      originalText: params.originalText,
      knowledgeEntryId: params.knowledgeEntryId,
      englishName: params.englishName,
      proposedUrduName: bilingual.needsUrduReview ? null : bilingual.proposedUrduName,
      urduAliases: bilingual.needsUrduReview ? null : bilingual.urduAliases,
      transliteration: bilingual.transliteration,
      actorUserId: params.actorUserId,
      masterRecords: params.masterRecords,
    });
  }

  return {
    created: !existing,
    skippedReviewed: false,
    matchStatus: comparison.matchStatus,
    workflowStatus,
    needsUrduReview: needsUrdu,
  };
}

/**
 * Runs initial discovery and comparison against the existing Quick Prescriber dataset
 * without modifying QuickPrescriberEntry or auto-publishing any complaints.
 */
export async function discoverComplaintsFromQuickPrescriber(
  actorUserId = "system-discovery"
): Promise<DiscoveryRunReport> {
  await ensureChiefComplaintsSeeded(db);
  const { sourceId, versionId } = await syncQuickPrescriberToKnowledgeLibrary(actorUserId);

  const [qpEntries, masterRecords] = await Promise.all([
    db.quickPrescriberEntry.findMany({
      where: { active: true },
      orderBy: [{ sourcePage: "asc" }, { category: "asc" }, { symptom: "asc" }],
    }),
    db.chiefComplaint.findMany({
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
    }),
  ]);

  const report: DiscoveryRunReport = {
    sourceId,
    sourceName: "Quick Prescriber",
    totalAnalyzed: qpEntries.length,
    eligibleComplaints: 0,
    rejectedNonComplaint: 0,
    exactMatches: 0,
    aliasMatches: 0,
    similarMatches: 0,
    newCandidates: 0,
    autoMatched: 0,
    needsUrduReview: 0,
    createdCandidates: 0,
    skippedAlreadyReviewed: 0,
  };

  for (const entry of qpEntries) {
    const classification = classifyComplaintCandidate(entry.symptom);
    if (!classification.eligible) {
      report.rejectedNonComplaint++;
      continue;
    }
    report.eligibleComplaints++;

    const res = await upsertDiscoveredCandidate({
      candidateKey: `qp:${entry.id}`,
      sourceId,
      sourceName: "Quick Prescriber",
      sourceVersionId: versionId,
      documentId: null,
      pageNumber: entry.sourcePage,
      knowledgeEntryId: null,
      quickPrescriberEntryId: entry.id,
      originalText: entry.symptom,
      extractedCategory: entry.category,
      extractedSubcategory: entry.subcategory,
      englishName: classification.cleanedEnglishName,
      actorUserId,
      masterRecords,
    });

    if (res.created) report.createdCandidates++;
    if (res.skippedReviewed) report.skippedAlreadyReviewed++;
    if (res.workflowStatus === "AUTO_MATCHED") report.autoMatched++;
    if (res.matchStatus === "EXACT_EXISTING") report.exactMatches++;
    else if (res.matchStatus === "ALIAS_EXISTING") report.aliasMatches++;
    else if (res.matchStatus === "SIMILAR_EXISTING" || res.matchStatus === "NEEDS_MANUAL_REVIEW")
      report.similarMatches++;
    else if (res.matchStatus === "NEW_CANDIDATE") report.newCandidates++;
    if (res.needsUrduReview) report.needsUrduReview++;
  }

  return report;
}

/**
 * Extracts and compares candidate Chief Complaints from a Knowledge Library source's entries.
 * Idempotent per source + entry key; preserves already-reviewed candidates across reprocessing & versions.
 */
export async function discoverComplaintsFromKnowledgeSource(params: {
  sourceId: string;
  versionId?: string | null;
  documentId?: string | null;
}): Promise<DiscoveryRunReport> {
  await ensureChiefComplaintsSeeded(db);

  const source = await db.knowledgeSource.findUnique({
    where: { id: params.sourceId },
    select: { id: true, name: true, slug: true },
  });
  if (!source) {
    throw new Error("Knowledge source not found.");
  }

  if (source.slug === "quick-prescriber") {
    return discoverComplaintsFromQuickPrescriber();
  }

  const [entries, masterRecords] = await Promise.all([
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
        subcategory: true,
        synonyms: true,
        urduAliases: true,
        transliteration: true,
        normalizedSearchTerms: true,
        isActive: true,
      },
    }),
  ]);

  const report: DiscoveryRunReport = {
    sourceId: source.id,
    sourceName: source.name,
    totalAnalyzed: entries.length,
    eligibleComplaints: 0,
    rejectedNonComplaint: 0,
    exactMatches: 0,
    aliasMatches: 0,
    similarMatches: 0,
    newCandidates: 0,
    autoMatched: 0,
    needsUrduReview: 0,
    createdCandidates: 0,
    skippedAlreadyReviewed: 0,
  };

  for (const entry of entries) {
    const classification = classifyComplaintCandidate(entry.symptom);
    if (!classification.eligible) {
      report.rejectedNonComplaint++;
      continue;
    }
    report.eligibleComplaints++;

    const normTerm = normalizeEnglishTerm(classification.cleanedEnglishName);
    const res = await upsertDiscoveredCandidate({
      candidateKey: `kl:${source.id}:${normTerm}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceVersionId: entry.versionId,
      documentId: params.documentId || null,
      pageNumber: entry.sourcePage,
      knowledgeEntryId: entry.id,
      quickPrescriberEntryId: null,
      originalText: entry.symptom,
      extractedCategory: entry.categoryName,
      extractedSubcategory: entry.subcategory,
      englishName: classification.cleanedEnglishName,
      masterRecords,
    });

    if (res.created) report.createdCandidates++;
    if (res.skippedReviewed) report.skippedAlreadyReviewed++;
    if (res.workflowStatus === "AUTO_MATCHED") report.autoMatched++;
    if (res.matchStatus === "EXACT_EXISTING") report.exactMatches++;
    else if (res.matchStatus === "ALIAS_EXISTING") report.aliasMatches++;
    else if (res.matchStatus === "SIMILAR_EXISTING" || res.matchStatus === "NEEDS_MANUAL_REVIEW")
      report.similarMatches++;
    else if (res.matchStatus === "NEW_CANDIDATE") report.newCandidates++;
    if (res.needsUrduReview) report.needsUrduReview++;
  }

  return report;
}

/**
 * Safely enriches existing approved Master ChiefComplaint records that are missing urduName,
 * without overwriting any existing Urdu names.
 */
export async function backfillMissingMasterUrduTranslations(): Promise<{
  checked: number;
  updated: number;
}> {
  const missing = await db.chiefComplaint.findMany({
    where: {
      tenantId: null,
      OR: [{ urduName: null }, { urduName: "" }],
    },
  });

  let updated = 0;
  for (const m of missing) {
    const translated = translateClinicalTermToUrdu({
      englishName: m.name,
      rawCategory: m.category,
    });
    if (!translated.urduName || translated.needsUrduReview) continue;

    const mergedSearch = Array.from(
      new Set(
        [
          normalizeEnglishTerm(m.name),
          normalizeUrduTerm(translated.urduName),
          ...(m.normalizedSearchTerms || "").split(/\|+/).map((s) => s.trim()),
          ...(translated.urduAliases || "")
            .split(/[,;/]+/)
            .map((s) => normalizeUrduTerm(s)),
        ].filter(Boolean)
      )
    ).join(" | ");

    await db.chiefComplaint.update({
      where: { id: m.id },
      data: {
        urduName: translated.urduName,
        urduAliases: m.urduAliases || translated.urduAliases || null,
        transliteration: m.transliteration || translated.transliteration || null,
        normalizedSearchTerms: mergedSearch || null,
      },
    });
    updated++;
  }

  return { checked: missing.length, updated };
}

export interface UrduRepairReport {
  totalScanned: number;
  successfullyTranslated: number;
  alreadyTranslated: number;
  needsContextualVerification: number;
  failedAfterRetries: number;
  promotedToNew: number;
  masterUpdated: number;
  nextCursor: string | null;
  done: boolean;
}

/**
 * Resumable, idempotent batch repair for all untranslated or invalid-Urdu records
 * across ChiefComplaint master records and ChiefComplaintCandidate discovery records.
 * Never overwrites manually edited or verified Urdu translations and never creates duplicates.
 */
export async function repairUntranslatedUrduRecords(options?: {
  batchSize?: number;
  cursor?: string | null;
}): Promise<UrduRepairReport> {
  const batchSize = Math.min(200, Math.max(10, options?.batchSize || 100));

  let masterUpdated = 0;
  // On first batch (no cursor), also repair any master ChiefComplaint missing valid Urdu
  if (!options?.cursor) {
    const masters = await db.chiefComplaint.findMany({
      where: { tenantId: null },
    });
    for (const m of masters) {
      if (validateUrduTranslation(m.urduName, m.name).valid) continue;
      const translated = await translateClinicalTermToUrduAsync({
        englishName: m.name,
        rawCategory: m.category,
      });
      if (!validateUrduTranslation(translated.urduName, m.name).valid) continue;

      const mergedSearch = Array.from(
        new Set(
          [
            normalizeEnglishTerm(m.name),
            normalizeUrduTerm(translated.urduName),
            ...(m.normalizedSearchTerms || "").split(/\|+/).map((s) => s.trim()),
            ...(translated.urduAliases || "")
              .split(/[,;/]+/)
              .map((s) => normalizeUrduTerm(s)),
          ].filter(Boolean)
        )
      ).join(" | ");

      await db.chiefComplaint.update({
        where: { id: m.id },
        data: {
          urduName: translated.urduName,
          urduAliases: m.urduAliases || translated.urduAliases || null,
          transliteration: m.transliteration || translated.transliteration || null,
          normalizedSearchTerms: mergedSearch || null,
        },
      });
      masterUpdated++;
    }
  }

  const candidates = await db.chiefComplaintCandidate.findMany({
    where: {
      workflowStatus: { not: "ARCHIVED_REJECTED" },
      reviewStatus: { not: "REJECTED" },
    },
    include: {
      source: { select: { name: true } },
    },
    orderBy: { id: "asc" },
    take: batchSize + 1,
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  });

  const hasMore = candidates.length > batchSize;
  const pageItems = hasMore ? candidates.slice(0, batchSize) : candidates;
  const nextCursor = hasMore ? pageItems[pageItems.length - 1]?.id || null : null;

  let totalScanned = 0;
  let successfullyTranslated = 0;
  let alreadyTranslated = 0;
  let needsContextualVerification = 0;
  let failedAfterRetries = 0;
  let promotedToNew = 0;

  for (const c of pageItems) {
    totalScanned++;

    // Preserve manually edited or manually verified Urdu translations
    const existingValid = validateUrduTranslation(c.proposedUrduName, c.englishName).valid;
    if (
      existingValid &&
      (c.isManuallyEdited ||
        c.isManuallyVerified ||
        c.translationStatus === "EDITED" ||
        c.translationStatus === "APPROVED" ||
        (!c.needsUrduReview && c.translationConfidence >= 0.85))
    ) {
      alreadyTranslated++;
      continue;
    }

    try {
      const translated = await translateClinicalTermToUrduAsync({
        englishName: c.englishName,
        rawCategory: c.extractedCategory || c.suggestedCategory,
        contextText: c.originalText,
        sourceName: c.source?.name || null,
        pageNumber: c.pageNumber,
        existingUrduName: c.proposedUrduName,
        existingTranslationStatus: c.translationStatus,
        isManuallyEdited: c.isManuallyEdited,
        isManuallyVerified: c.isManuallyVerified,
      });

      if (!validateUrduTranslation(translated.urduName, c.englishName).valid) {
        failedAfterRetries++;
        continue;
      }

      const isSimilarityBlocked =
        c.matchStatus === "SIMILAR_EXISTING" ||
        c.matchStatus === "NEEDS_MANUAL_REVIEW";
      const isAutoMatched = c.workflowStatus === "AUTO_MATCHED";
      const isAdded = c.workflowStatus === "ADDED";

      let nextWorkflowStatus = c.workflowStatus;
      let nextReviewReason = c.reviewReason;

      if (!isAutoMatched && !isAdded) {
        if (isSimilarityBlocked || translated.needsUrduReview) {
          nextWorkflowStatus = "NEEDS_REVIEW";
          nextReviewReason = isSimilarityBlocked
            ? c.matchReason
            : translated.reviewReason;
        } else {
          if (c.workflowStatus === "NEEDS_REVIEW") promotedToNew++;
          nextWorkflowStatus = "NEW";
          nextReviewReason = null;
        }
      }

      const normalizedTerms = Array.from(
        new Set(
          [
            normalizeEnglishTerm(c.englishName),
            normalizeUrduTerm(translated.urduName),
            ...(translated.urduAliases || "")
              .split(/[,;/]+/)
              .map((s) => normalizeUrduTerm(s)),
            ...(c.normalizedTerms || "").split(/\|+/).map((s) => s.trim()),
          ].filter(Boolean)
        )
      ).join(" | ");

      await db.chiefComplaintCandidate.update({
        where: { id: c.id },
        data: {
          proposedUrduName: translated.urduName,
          urduAliases: c.urduAliases || translated.urduAliases || null,
          transliteration: c.transliteration || translated.transliteration || null,
          normalizedTerms,
          translationSource: translated.translationSource,
          translationMethod: translated.translationMethod,
          translationConfidence: translated.translationConfidence,
          translationStatus: translated.translationStatus,
          lastTranslatedAt: new Date(),
          needsUrduReview: translated.needsUrduReview,
          workflowStatus: nextWorkflowStatus,
          reviewReason: nextReviewReason,
        },
      });

      if (translated.needsUrduReview) {
        needsContextualVerification++;
      } else {
        successfullyTranslated++;
      }
    } catch {
      failedAfterRetries++;
    }
  }

  return {
    totalScanned,
    successfullyTranslated,
    alreadyTranslated,
    needsContextualVerification,
    failedAfterRetries,
    promotedToNew,
    masterUpdated,
    nextCursor,
    done: !hasMore,
  };
}

export function buildMasterScopeKey(name: string): string {
  return buildScopeKey(null, name);
}
