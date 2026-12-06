import { db } from "./db";
import { ensureChiefComplaintsSeeded } from "./chief-complaints-seed";
import { syncQuickPrescriberToKnowledgeLibrary } from "./knowledge-library-migration";
import { buildScopeKey } from "@/data/chief-complaints-library";

export type ComplaintMatchStatus =
  | "EXACT_EXISTING"
  | "ALIAS_EXISTING"
  | "SIMILAR_EXISTING"
  | "NEW_CANDIDATE"
  | "NEEDS_MANUAL_REVIEW";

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
  return (input || "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/ae/g, "e")
    .replace(/oe/g, "e")
    .replace(/haemorrh/g, "hemorrh")
    .replace(/leucorrh/g, "leukorrh")
    .replace(/diarrh/g, "diarrh")
    .replace(/tumour/g, "tumor")
    .replace(/anaemi/g, "anemi")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeUrduTerm(input?: string | null): string {
  return (input || "")
    .replace(/[\u064B-\u065F\u0670]/g, "") // strip diacritics
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ہ")
    .replace(/[^\u0600-\u06FF0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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

/**
 * Verified clinical Urdu translations & transliterations for common complaints.
 * Strictly uses Pakistani clinical Urdu terminology (never Hindi script/vocabulary).
 * Unmapped complaints are intentionally flagged `needsUrduReview = true` rather than invented.
 */
const VERIFIED_URDU_COMPLAINT_MAP: Record<
  string,
  { urdu: string; aliases?: string; transliteration?: string; category?: string }
> = {
  headache: { urdu: "سر درد", aliases: "sar dard, درد سر", transliteration: "sar dard", category: "Headache and Migraine" },
  migraine: { urdu: "آدھے سر کا درد", aliases: "شقیقہ, درد شقیقہ", transliteration: "aadhe sar ka dard", category: "Headache and Migraine" },
  vertigo: { urdu: "چکر آنا", aliases: "سر چکرانا", transliteration: "chakkar aana", category: "Neurological Complaints" },
  dizziness: { urdu: "چکر آنا", aliases: "سر چکرانا", transliteration: "chakkar aana", category: "Neurological Complaints" },
  fever: { urdu: "بخار", aliases: "تپ", transliteration: "bukhar", category: "Fever and Temperature" },
  pyrexia: { urdu: "بخار", transliteration: "bukhar", category: "Fever and Temperature" },
  vomiting: { urdu: "قے / الٹی", aliases: "الٹیاں, قے آنا", transliteration: "qai ulti", category: "Nausea and Vomiting" },
  nausea: { urdu: "متلی", aliases: "جی متلانا", transliteration: "matli", category: "Nausea and Vomiting" },
  cough: { urdu: "کھانسی", aliases: "سعال", transliteration: "khansi", category: "Cough and Throat" },
  cold: { urdu: "نزلہ و زکام", aliases: "زکام", transliteration: "nazla zukam", category: "Respiratory Complaints" },
  coryza: { urdu: "نزلہ و زکام", aliases: "ناک بہنا", transliteration: "nazla zukam", category: "Respiratory Complaints" },
  asthma: { urdu: "دمہ / سانس کی تنگی", aliases: "سانس پھولنا", transliteration: "dama sans ki tangi", category: "Respiratory Complaints" },
  sinusitis: { urdu: "سائنس / نزلہ کی بندش", transliteration: "sinus", category: "ENT Complaints" },
  tonsillitis: { urdu: "ٹانسلز / گلے کے غدود کی سوجن", transliteration: "gala soojan", category: "Cough and Throat" },
  constipation: { urdu: "قبض", transliteration: "qabz", category: "Constipation and Diarrhea" },
  diarrhea: { urdu: "اسہال / دست", aliases: "پیٹ خراب", transliteration: "ishaal dast", category: "Constipation and Diarrhea" },
  dysentery: { urdu: "پیچش / مروڑ", transliteration: "pechish", category: "Constipation and Diarrhea" },
  acidity: { urdu: "تیزابیت / سینے کی جلن", aliases: "معدے کی تیزابیت", transliteration: "tezabiyat", category: "Gastrointestinal Complaints" },
  indigestion: { urdu: "بدہضمی", transliteration: "badhazmi", category: "Gastrointestinal Complaints" },
  flatulence: { urdu: "گیس / پیٹ پھولنا", aliases: "اپھارہ", transliteration: "gas aphara", category: "Gastrointestinal Complaints" },
  piles: { urdu: "بواسیر", aliases: "مسے", transliteration: "bawasir", category: "Gastrointestinal Complaints" },
  hemorrhoids: { urdu: "بواسیر", transliteration: "bawasir", category: "Gastrointestinal Complaints" },
  "abdominal pain": { urdu: "پیٹ درد", aliases: "درد شکم", transliteration: "pait dard", category: "Abdominal Pain" },
  "back pain": { urdu: "کمر درد", aliases: "پشت کا درد", transliteration: "kamar dard", category: "Joint and Back Pain" },
  backache: { urdu: "کمر درد", transliteration: "kamar dard", category: "Joint and Back Pain" },
  sciatica: { urdu: "عرق النساء / لنگڑی کا درد", transliteration: "arq un nisa", category: "Joint and Back Pain" },
  "joint pain": { urdu: "جوڑوں کا درد", aliases: "گٹھیا", transliteration: "joron ka dard", category: "Joint and Back Pain" },
  arthritis: { urdu: "جوڑوں کی سوزش / گٹھیا", transliteration: "gathiya", category: "Joint and Back Pain" },
  "hair fall": { urdu: "بالوں کا گرنا", aliases: "بال جھڑنا", transliteration: "balon ka girna", category: "Skin & Hair" },
  alopecia: { urdu: "بالوں کا گرنا / گنج پن", transliteration: "ganj pan", category: "Skin & Hair" },
  acne: { urdu: "مہاسے / کیل مہاسے", aliases: "دانے", transliteration: "muhase", category: "Skin Complaints" },
  eczema: { urdu: "ایگزیما / داد و چنبل", transliteration: "eczema", category: "Skin Complaints" },
  psoriasis: { urdu: "چنبل / سورائسس", transliteration: "chanbal", category: "Skin Complaints" },
  urticaria: { urdu: "پتی اچھلنا / چھپاکی", transliteration: "patti uchalna", category: "Allergy and Itching" },
  itching: { urdu: "خارش", aliases: "جلد کی خارش", transliteration: "kharish", category: "Allergy and Itching" },
  insomnia: { urdu: "نیند کی کمی / بے خوابی", transliteration: "neend ki kami", category: "Sleep Disorders" },
  anxiety: { urdu: "گھبراہٹ و بے چینی", aliases: "ذہنی دباؤ", transliteration: "ghabrahat bechaini", category: "Mental and Emotional Symptoms" },
  depression: { urdu: "اداسی / ڈپریشن", transliteration: "udasi", category: "Mental and Emotional Symptoms" },
  "kidney stone": { urdu: "گردے کی پتھری", aliases: "پتھری کا درد", transliteration: "gurday ki pathri", category: "Urinary Complaints" },
  "renal colic": { urdu: "گردے کا درد / پتھری", transliteration: "gurday ka dard", category: "Urinary Complaints" },
  leukorrhea: { urdu: "لیکوریا / سیلان الرحم", transliteration: "leukorrhea", category: "Female Health Complaints" },
  pcos: { urdu: "پولی سسٹک اووری (PCOS)", transliteration: "pcos", category: "Female Health Complaints" },
  dysmenorrhea: { urdu: "ماہواری کا درد", transliteration: "mahwari ka dard", category: "Female Health Complaints" },
  "ear pain": { urdu: "کان کا درد", transliteration: "kaan ka dard", category: "ENT Complaints" },
  toothache: { urdu: "دانت کا درد", transliteration: "daant ka dard", category: "ENT Complaints" },
  "sore throat": { urdu: "گلے کی خراش / درد", transliteration: "gale ki kharash", category: "Cough and Throat" },
  "high blood pressure": { urdu: "بلند فشارِ خون / ہائی بلڈ پریشر", transliteration: "high blood pressure", category: "Cardiovascular Complaints" },
  hypertension: { urdu: "ہائی بلڈ پریشر", transliteration: "hypertension", category: "Cardiovascular Complaints" },
  palpitations: { urdu: "دل کی دھڑکن تیز ہونا", transliteration: "dil ki dhadkan", category: "Cardiovascular Complaints" },
  "nosebleed": { urdu: "نکسیر پھوٹنا / ناک سے خون آنا", transliteration: "nakseer", category: "ENT Complaints" },
  epistaxis: { urdu: "نکسیر پھوٹنا", transliteration: "nakseer", category: "ENT Complaints" },
  boils: { urdu: "پھوڑے پھنسیاں", transliteration: "phode phunsiyan", category: "Skin Complaints" },
  warts: { urdu: "مسے", transliteration: "masse", category: "Skin Complaints" },
  jaundice: { urdu: "یرقان / پیلیا", transliteration: "yarqan", category: "Gastrointestinal Complaints" },
  anemia: { urdu: "خون کی کمی", transliteration: "khoon ki kami", category: "General Symptoms" },
  weakness: { urdu: "کمزوری / نقاہت", transliteration: "kamzori", category: "General Symptoms" },
  bedwetting: { urdu: "بستر پر پیشاب کرنا", transliteration: "bistar par peshab", category: "Children's Complaints" },
  teething: { urdu: "بچوں کے دانت نکلنے کی تکلیف", transliteration: "daant nikalna", category: "Children's Complaints" },
  "burning urination": { urdu: "پیشاب میں جلن", transliteration: "peshab mein jalan", category: "Urinary Complaints" },
  conjunctivitis: { urdu: "آنکھوں کی سرخی / آشوبِ چشم", transliteration: "aankhon ki surkhi", category: "Eye Complaints" },
  "eye strain": { urdu: "آنکھوں کی تھکاوٹ / درد", transliteration: "aankhon ki thakawat", category: "Eye Complaints" },
  "sprain": { urdu: "موچ آنا", transliteration: "moch aana", category: "Musculoskeletal Complaints" },
  "muscle cramps": { urdu: "پٹھوں کا کھنچاؤ / اینٹھن", transliteration: "pathon ka khinchao", category: "Musculoskeletal Complaints" },
};

const VERIFIED_SYNONYM_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["headache", "cephalalgia", "pain in head"],
  ["vomiting", "emesis", "throwing up"],
  ["fever", "pyrexia", "high temperature"],
  ["cold", "coryza", "rhinitis", "runny nose", "cold runny nose"],
  ["itching", "pruritus", "skin itching"],
  ["piles", "hemorrhoids"],
  ["vertigo", "dizziness", "giddiness"],
  ["insomnia", "sleeplessness"],
  ["nosebleed", "epistaxis"],
  ["hair fall", "alopecia", "hair loss"],
  ["urticaria", "hives", "nettle rash"],
  ["indigestion", "dyspepsia"],
  ["anemia", "anaemia", "low hemoglobin"],
  ["kidney stone", "renal calculi", "renal colic"],
  ["burning urination", "dysuria", "painful urination"],
  ["sore throat", "pharyngitis", "throat pain"],
  ["high blood pressure", "hypertension"],
  ["bedwetting", "enuresis", "nocturnal enuresis"],
  ["boils", "furuncles", "abscess"],
];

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
  matchedComplaintId: string | null;
  matchedComplaintName: string | null;
  matchReason: string | null;
}

export function compareCandidateWithMasterLibrary(
  englishName: string,
  proposedUrduName: string | null,
  masterRecords: readonly MasterComplaintRecord[]
): DuplicateComparisonResult {
  const normEng = normalizeEnglishTerm(englishName);
  const normUrdu = normalizeUrduTerm(proposedUrduName);
  const candTokens = tokenizeMeaningful(englishName);

  // 1. Exact English or Exact Normalized Urdu match
  for (const m of masterRecords) {
    if (normalizeEnglishTerm(m.name) === normEng && normEng.length > 0) {
      return {
        matchStatus: "EXACT_EXISTING",
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Exact English match with "${m.name}".`,
      };
    }
    if (normUrdu && m.urduName && normalizeUrduTerm(m.urduName) === normUrdu) {
      return {
        matchStatus: "EXACT_EXISTING",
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
      ...(m.synonyms || "").split(/[,;]+/),
      ...(m.transliteration || "").split(/[,;]+/),
    ]
      .map((s) => normalizeEnglishTerm(s))
      .filter(Boolean);

    if (aliasTokens.includes(normEng)) {
      return {
        matchStatus: "ALIAS_EXISTING",
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Matches existing alias/synonym on "${m.name}".`,
      };
    }

    if (normUrdu && m.urduAliases) {
      const urduAliasTokens = m.urduAliases
        .split(/[,;/]+/)
        .map((s) => normalizeUrduTerm(s))
        .filter(Boolean);
      if (urduAliasTokens.includes(normUrdu)) {
        return {
          matchStatus: "ALIAS_EXISTING",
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
          matchedComplaintId: m.id,
          matchedComplaintName: m.name,
          matchReason: `Verified clinical synonym of "${m.name}".`,
        };
      }
    }
  }

  // 3. Conservative Token & Similarity check (never auto-merge distinct conditions)
  let bestSimilar: { record: MasterComplaintRecord; score: number; reason: string } | null =
    null;

  for (const m of masterRecords) {
    const masterTokens = tokenizeMeaningful(m.name);
    const sameTokenBag =
      candTokens.length > 0 &&
      candTokens.length === masterTokens.length &&
      candTokens.every((t) => masterTokens.includes(t));

    if (sameTokenBag) {
      return {
        matchStatus: "SIMILAR_EXISTING",
        matchedComplaintId: m.id,
        matchedComplaintName: m.name,
        matchReason: `Same word tokens as "${m.name}" (e.g. word-order variation). Review before merging or adding.`,
      };
    }

    const synPhrases = (m.synonyms || "")
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const phrase of synPhrases) {
      const synTokens = tokenizeMeaningful(phrase);
      const overlap = candTokens.filter((t) => synTokens.includes(t)).length;
      if (
        candTokens.length >= 2 &&
        overlap === candTokens.length &&
        synTokens.length <= candTokens.length + 1
      ) {
        return {
          matchStatus: "SIMILAR_EXISTING",
          matchedComplaintId: m.id,
          matchedComplaintName: m.name,
          matchReason: `Similar phrasing to "${m.name}" alias "${phrase}". Manual review required.`,
        };
      }
    }

    const sim = stringSimilarity(englishName, m.name);
    if (sim >= 0.72 && (!bestSimilar || sim > bestSimilar.score)) {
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
      (!bestSimilar || 0.68 > bestSimilar.score)
    ) {
      bestSimilar = {
        record: m,
        score: 0.68,
        reason: `Overlapping clinical terms with "${m.name}". Manual review required.`,
      };
    }
  }

  if (bestSimilar) {
    return {
      matchStatus:
        bestSimilar.score >= 0.72 ? "SIMILAR_EXISTING" : "NEEDS_MANUAL_REVIEW",
      matchedComplaintId: bestSimilar.record.id,
      matchedComplaintName: bestSimilar.record.name,
      matchReason: bestSimilar.reason,
    };
  }

  return {
    matchStatus: "NEW_CANDIDATE",
    matchedComplaintId: null,
    matchedComplaintName: null,
    matchReason: "No matching record found in Chief Complaints master library.",
  };
}

export function resolveProposedBilingualFields(
  englishName: string,
  rawCategory?: string | null
) {
  const norm = normalizeEnglishTerm(englishName);
  const direct = VERIFIED_URDU_COMPLAINT_MAP[norm];
  const suggestedCategory =
    direct?.category || mapSourceCategoryToMasterCategory(rawCategory);
  const proposedUrduName = direct?.urdu || null;
  const needsUrduReview = !proposedUrduName;

  const normalizedTerms = Array.from(
    new Set(
      [
        norm,
        ...(direct?.aliases ? direct.aliases.split(/[,;/]+/).map((s) => s.trim()) : []),
        direct?.transliteration || "",
        proposedUrduName ? normalizeUrduTerm(proposedUrduName) : "",
      ].filter(Boolean)
    )
  ).join(" | ");

  return {
    proposedUrduName,
    englishAliases: direct?.transliteration || null,
    urduAliases: direct?.aliases || null,
    transliteration: direct?.transliteration || null,
    suggestedCategory,
    needsUrduReview,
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
  needsUrduReview: number;
  createdCandidates: number;
  skippedAlreadyReviewed: number;
}

async function upsertDiscoveredCandidate(params: {
  candidateKey: string;
  sourceId: string;
  sourceVersionId?: string | null;
  documentId?: string | null;
  pageNumber?: number | null;
  knowledgeEntryId?: string | null;
  quickPrescriberEntryId?: string | null;
  originalText: string;
  extractedCategory?: string | null;
  extractedSubcategory?: string | null;
  englishName: string;
  masterRecords: MasterComplaintRecord[];
}): Promise<{
  created: boolean;
  skippedReviewed: boolean;
  matchStatus: ComplaintMatchStatus;
  needsUrduReview: boolean;
}> {
  const existing = await db.chiefComplaintCandidate.findUnique({
    where: { candidateKey: params.candidateKey },
  });

  // Never overwrite candidates that Super Admin already reviewed
  if (existing && existing.reviewStatus !== "PENDING") {
    return {
      created: false,
      skippedReviewed: true,
      matchStatus: existing.matchStatus as ComplaintMatchStatus,
      needsUrduReview: existing.needsUrduReview,
    };
  }

  const bilingual = resolveProposedBilingualFields(
    params.englishName,
    params.extractedCategory
  );
  const comparison = compareCandidateWithMasterLibrary(
    params.englishName,
    bilingual.proposedUrduName,
    params.masterRecords
  );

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
      matchedComplaintId: comparison.matchedComplaintId,
      matchedComplaintName: comparison.matchedComplaintName,
      matchReason: comparison.matchReason,
      needsUrduReview:
        comparison.matchStatus === "NEW_CANDIDATE" && bilingual.needsUrduReview,
      reviewStatus: "PENDING",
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
      suggestedCategory: bilingual.suggestedCategory,
      normalizedTerms: bilingual.normalizedTerms,
      matchStatus: comparison.matchStatus,
      matchedComplaintId: comparison.matchedComplaintId,
      matchedComplaintName: comparison.matchedComplaintName,
      matchReason: comparison.matchReason,
      needsUrduReview:
        comparison.matchStatus === "NEW_CANDIDATE" && bilingual.needsUrduReview,
    },
  });

  return {
    created: !existing,
    skippedReviewed: false,
    matchStatus: comparison.matchStatus,
    needsUrduReview:
      comparison.matchStatus === "NEW_CANDIDATE" && bilingual.needsUrduReview,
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
      sourceVersionId: versionId,
      documentId: null,
      pageNumber: entry.sourcePage,
      knowledgeEntryId: null,
      quickPrescriberEntryId: entry.id,
      originalText: entry.symptom,
      extractedCategory: entry.category,
      extractedSubcategory: entry.subcategory,
      englishName: classification.cleanedEnglishName,
      masterRecords,
    });

    if (res.created) report.createdCandidates++;
    if (res.skippedReviewed) report.skippedAlreadyReviewed++;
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
    if (res.matchStatus === "EXACT_EXISTING") report.exactMatches++;
    else if (res.matchStatus === "ALIAS_EXISTING") report.aliasMatches++;
    else if (res.matchStatus === "SIMILAR_EXISTING" || res.matchStatus === "NEEDS_MANUAL_REVIEW")
      report.similarMatches++;
    else if (res.matchStatus === "NEW_CANDIDATE") report.newCandidates++;
    if (res.needsUrduReview) report.needsUrduReview++;
  }

  return report;
}

export function buildMasterScopeKey(name: string): string {
  return buildScopeKey(null, name);
}
