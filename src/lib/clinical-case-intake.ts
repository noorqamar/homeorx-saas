import crypto from "node:crypto";
import {
  isLlmProviderConfigured,
  tryExtractWithConfiguredLlm,
  type LlmExtractedItem,
} from "./clinical-llm-extractor";

export type IntakeSourceType =
  | "VOICE"
  | "DOCTOR_NOTES"
  | "DOCUMENT"
  | "PATIENT_HISTORY"
  | "MANUAL";

export type IntakeConfidence = "HIGH" | "MEDIUM" | "LOW";

export type IntakePolarity =
  | "PRESENT"
  | "ABSENT"
  | "DENIED"
  | "UNCERTAIN"
  | "HISTORICAL";

export type LanguageDetected = "english" | "urdu" | "roman-urdu" | "mixed";

export type ExtractionProvider =
  | "HOMEORX_MULTILINGUAL_NLP"
  | "GEMINI_LLM"
  | "OPENAI_LLM";

export type IntakeCategoryKey =
  | "chiefComplaints"
  | "clinicalSymptoms"
  | "aggravatingFactors"
  | "relievingFactors"
  | "concomitantSymptoms"
  | "mentalEmotionalSymptoms"
  | "generalSymptoms"
  | "medicalHistory";

export interface ExtractedClinicalItem {
  id: string;
  text: string;
  normalizedText?: string;
  urduText?: string | null;
  matchedId?: string | null;
  matchedName?: string | null;
  isNewCandidate?: boolean;
  historicalTag?: string | null;
  anatomicalLocation?: string | null;
  sensation?: string | null;
  modality?: string | null;
  polarity?: IntakePolarity;
  timeContext?: string | null;
  sourceText?: string;
  sourceType: IntakeSourceType;
  sourceLabel: string;
  confidence: IntakeConfidence;
  approved: boolean;
  aiClassified: boolean;
}

export interface IntakeConflictNotice {
  id: string;
  description: string;
  sources: string[];
}

export interface ClinicalCaseSourceInput {
  voiceTranscript?: string;
  manualNotes?: string;
  documents?: Array<{
    fileName: string;
    extractedText: string;
    ocrRequired?: boolean;
  }>;
  patientContext?: {
    patientId: string;
    name?: string;
    age?: number | null;
    gender?: string | null;
    allergies?: string | null;
    medicalHistory?: string | null;
  } | null;
}

export interface ClinicalLibrarySnapshot {
  chiefComplaints: Array<{
    id: string;
    name: string;
    urduName?: string | null;
    synonyms?: string | null;
    urduAliases?: string | null;
    transliteration?: string | null;
    normalizedSearchTerms?: string | null;
  }>;
  clinicalSymptoms: Array<{
    id: string;
    englishName: string;
    urduName?: string | null;
    category?: string | null;
    englishAliases?: string | null;
    urduAliases?: string | null;
    transliteration?: string | null;
    normalizedSearchTerms?: string | null;
  }>;
  aggravatingFactors: Array<{
    id: string;
    name: string;
    urduName?: string | null;
  }>;
  relievingFactors: Array<{
    id: string;
    name: string;
    urduName?: string | null;
  }>;
}

export interface StructuredCaseExtraction {
  engine: "HOMEORX_BILINGUAL_NLP" | "AI_ENHANCED";
  originalText: string;
  normalizedEnglish: string;
  languageDetected: LanguageDetected;
  extractionProvider: ExtractionProvider;
  llmConfigured: boolean;
  consolidatedSummary: string;
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>;
  conflicts: IntakeConflictNotice[];
  missingOrUnclear: string[];
}

function makeItemId(category: string, text: string, sourceLabel: string): string {
  return (
    "ext_" +
    crypto
      .createHash("sha1")
      .update(`${category}|${text.toLowerCase().trim()}|${sourceLabel}`)
      .digest("hex")
      .slice(0, 14)
  );
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((w) => w.length >= 3);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;
const ROMAN_URDU_MARKER_REGEX =
  /\b(hai|hain|hota|hoti|hote|tha|thi|the|nahi|nahin|naheen|aur|jiska|jisko|jinke|mein|main|se|ko|ka|ki|ke|barh|jata|jati|aaram|milta|milti|dard|bukhar|khansi|gala|gale|kharab|thandi|thanda|garam|cheezen|khane|peene|pine|nigalne|masla|takleef|kamzori|chakkar|matli|ulti|qabz|neend|pyas|bhook|shayad|lekin|magar|sath|saath|raat|subah|din|mareez|patient\s+hai)\b/gi;
const ENGLISH_CLINICAL_MARKER_REGEX =
  /\b(patient|denies|fever|cough|headache|pain|throat|swallowing|worse|better|nausea|vomiting|weakness|dizziness|anxiety|restlessness|thirst|appetite|sleep|maybe|probably|history|allergic|cold|warm|night|morning|abdomen|abdominal|chest|breathing)\b/gi;

export function detectLanguage(text: string): LanguageDetected {
  const trimmed = text.trim();
  if (!trimmed) return "english";

  const hasUrduScript = URDU_SCRIPT_REGEX.test(trimmed);
  const romanMatches = trimmed.match(ROMAN_URDU_MARKER_REGEX) || [];
  const englishMatches = trimmed.match(ENGLISH_CLINICAL_MARKER_REGEX) || [];

  if (hasUrduScript) {
    return romanMatches.length > 0 || englishMatches.length > 1
      ? "mixed"
      : "urdu";
  }

  if (romanMatches.length > 0) {
    return englishMatches.length >= 2 ? "mixed" : "roman-urdu";
  }

  return "english";
}

const FILLER_INTRO_PATTERNS: RegExp[] = [
  /^[a-z\u0600-\u06ff\s.'-]{1,50}\bpatient\s+(?:hai|hain|he|hy)\s*$/i,
  /^(?:mareez|mureez|patient)\s+(?:ka\s+naam\s+[a-z\s.'-]+\s*)?(?:ko|ka|ki|ke|hai|hain)?\s*$/i,
  /^(?:patient|mareez|mureez)\s+(?:ko|ka|ki|ke)\s+/i,
  /^(?:he|she|they|the\s+patient)\s+(?:has|have|is\s+having|complains?\s+of|presents?\s+with)\s+/i,
  /^(?:jiska|jisko|jinke|unka|unki|unhe|usko|uska|iski|iska)\s+/i,
  /^(?:اور|لیکن|مگر|جبکہ)\s+/,
];

function stripFillerIntro(clause: string): string {
  let cleaned = clause.replace(/^[-•*\d.)\s]+/, "").trim();
  for (const pattern of FILLER_INTRO_PATTERNS) {
    cleaned = cleaned.replace(pattern, "").trim();
  }
  return cleaned;
}

function splitClauses(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, "\n");
  const roughParts = normalized.split(
    /(?:\n+|(?<=[.!?۔])\s+|;\s*|[,\u060C]\s*|\s+\b(?:aur|jiska|jisko|jinke|lekin|magar|jabke|jabki|and|also|plus)\b\s+|\s+(?:اور|لیکن|مگر|جبکہ)\s+|\s+(?=(?:worse|better|aggravated|relieved|accompanied|associated|history\s+of|allerg|taking|diagnosed|ke\s+sa?ath|sa?ath\s+mein)\b)|(?=\s*کے\s*ساتھ))/i
  );

  const result: string[] = [];
  for (const part of roughParts) {
    const cleaned = stripFillerIntro(part);
    if (cleaned.length >= 3) {
      result.push(cleaned);
    }
  }
  return result;
}

interface PolarityAnalysis {
  polarity: IntakePolarity;
  confidenceOverride?: IntakeConfidence;
  strippedClause: string;
}

const DENIED_REGEX =
  /\b(denies|denied|refuses|negative\s+for|rules?\s+out|inkar)\b|انکار/i;
const ABSENT_REGEX =
  /\b(no|not|without|absent|absence\s+of|never|nahi|nahin|naheen|bilkul\s+nahi|koi\s+\w+\s+nahi)\b|نہیں|بغیر/i;
const UNCERTAIN_REGEX =
  /\b(maybe|perhaps|possibly|probably|might|uncertain|not\s+sure|suspect(?:ed)?|seems?\s+like|shayad|ho\s+sakta\s+hai|lagta\s+hai|mumkin\s+hai|pata\s+nahi)\b|شاید|ممکن\s*ہے|لگتا\s*ہے/i;

function detectPolarityAndUncertainty(clause: string): PolarityAnalysis {
  if (DENIED_REGEX.test(clause)) {
    const stripped = clause
      .replace(/\b(patient\s+)?(denies|denied|negative\s+for|rules?\s+out)\b/gi, "")
      .replace(/انکار/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return {
      polarity: "DENIED",
      strippedClause: stripped || clause,
    };
  }

  if (ABSENT_REGEX.test(clause)) {
    const stripped = clause
      .replace(
        /\b(bilkul\s+nahi\s+hai|nahi\s+hota\s+hai|nahi\s+hoti\s+hai|nahi\s+hai|nahi|nahin|naheen|no|not|without|absent|absence\s+of|never)\b/gi,
        ""
      )
      .replace(/نہیں\s*ہے|نہیں|بغیر/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return {
      polarity: "ABSENT",
      strippedClause: stripped || clause,
    };
  }

  if (UNCERTAIN_REGEX.test(clause)) {
    const stripped = clause
      .replace(
        /\b(maybe|perhaps|possibly|probably|might\s+be|uncertain|not\s+sure|shayad|ho\s+sakta\s+hai|lagta\s+hai|mumkin\s+hai)\b/gi,
        ""
      )
      .replace(/شاید|ممکن\s*ہے|لگتا\s*ہے/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return {
      polarity: "UNCERTAIN",
      confidenceOverride: "LOW",
      strippedClause: stripped || clause,
    };
  }

  return {
    polarity: "PRESENT",
    strippedClause: clause,
  };
}

function extractTimeContext(clause: string): string | null {
  const match = clause.match(
    /\b(at\s+night|in\s+the\s+morning|in\s+the\s+evening|since\s+\w+(?:\s+\w+)?|for\s+\d+\s+(?:days?|weeks?|months?|hours?)|raat\s+ko|subah(?:\s+ko)?|shaam\s+ko|\d+\s+din\s+se|do\s+din\s+se|kal\s+se)\b|رات\s*کو|صبح|شام\s*کو|کل\s*سے/i
  );
  if (!match) return null;
  const raw = match[0].toLowerCase();
  if (/raat|night|رات/.test(raw)) return "Night";
  if (/subah|morning|صبح/.test(raw)) return "Morning";
  if (/shaam|evening|شام/.test(raw)) return "Evening";
  if (/kal se|کل سے/.test(raw)) return "Since yesterday";
  return match[0].trim();
}

interface NormalizationRule {
  pattern: RegExp;
  englishText: string;
  urduText?: string;
  categoryHint?: IntakeCategoryKey;
  anatomicalLocation?: string;
  sensation?: string;
  modality?: string;
  alsoAddModality?: {
    category: "aggravatingFactors" | "relievingFactors";
    text: string;
    modality: string;
  };
}

const CLINICAL_NORMALIZATION_RULES: NormalizationRule[] = [
  // Throat & swallowing
  {
    pattern: /\b(gala\s*kharab|kharab\s*gala|sore\s*throat|throat\s*irritation)\b|گلا\s*خراب/i,
    englishText: "Sore throat",
    urduText: "گلا خراب",
    categoryHint: "chiefComplaints",
    anatomicalLocation: "Throat",
    sensation: "Soreness / irritation",
  },
  {
    pattern: /\b(gale\s*(?:mein|me|main)\s*dard|gala\s*dard|throat\s*pain|pain\s*in\s*throat)\b|گلے\s*میں\s*درد/i,
    englishText: "Throat pain",
    urduText: "گلے میں درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Throat",
    sensation: "Pain",
  },
  {
    pattern: /\b(nigalne\s*(?:se|mein|me)\s*dard|pain\s*(?:on|while|when)\s*swallowing|painful\s*swallowing|dysphagia)\b|نگلنے\s*سے\s*درد/i,
    englishText: "Pain on swallowing",
    urduText: "نگلنے میں درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Throat",
    sensation: "Pain",
    modality: "On swallowing",
    alsoAddModality: {
      category: "aggravatingFactors",
      text: "Worse from swallowing",
      modality: "Swallowing",
    },
  },
  // Cold / warm modalities
  {
    pattern:
      /\b(thandi\s+chee?z(?:en|ein|on)?\s+khane\s+se\s+(?:masla|takleef|dard|halat)?\s*(?:barh|zyada)|worse\s+(?:from|after)\s+(?:eating\s+|consuming\s+)?cold\s+(?:food|things|drinks))\b|ٹھنڈی\s*چیزیں\s*کھانے\s*سے/i,
    englishText: "Worse from consuming cold food or drinks",
    urduText: "ٹھنڈی چیزوں سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold food or drinks",
  },
  {
    pattern:
      /\b(thanda\s+pani\s+(?:peene|pine)\s+se\s+(?:masla|takleef|dard)?\s*(?:barh|zyada)|worse\s+from\s+cold\s+(?:water|drinks))\b|ٹھنڈا\s*پانی\s*پینے\s*سے/i,
    englishText: "Worse from cold drinks",
    urduText: "ٹھنڈے پانی سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold drinks",
  },
  {
    pattern:
      /\b(garam\s+pani\s+(?:peene|pine)?\s*se\s*(?:aaram|behtar|sukoon)|better\s+from\s+warm\s+(?:water|drinks))\b|گرم\s*پانی\s*سے\s*آرام/i,
    englishText: "Better from warm drinks",
    urduText: "گرم پانی سے آرام",
    categoryHint: "relievingFactors",
    modality: "Warm drinks",
  },
  {
    pattern:
      /\b(aaram\s+karne\s+se\s+(?:aaram|behtar|kam)|better\s+(?:from|by|with)\s+rest|relieved\s+by\s+rest)\b|آرام\s*کرنے\s*سے\s*آرام/i,
    englishText: "Better from rest",
    urduText: "آرام سے بہتری",
    categoryHint: "relievingFactors",
    modality: "Rest",
  },
  {
    pattern:
      /\b(chalne\s+phirne\s+se\s+(?:masla|takleef|dard)?\s*(?:barh|zyada)|worse\s+from\s+(?:motion|walking|movement))\b|چلنے\s*پھرنے\s*سے/i,
    englishText: "Worse from motion / walking",
    urduText: "حرکت سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Motion / walking",
  },
  {
    pattern:
      /\b(raat\s+ko\s+(?:masla|takleef|dard)?\s*(?:barh|zyada)|worse\s+at\s+night)\b|رات\s*کو\s*(?:تکلیف|درد)?\s*بڑھ/i,
    englishText: "Worse at night",
    urduText: "رات کو زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Night",
  },
  {
    pattern:
      /\b(subah\s+(?:ko\s+)?(?:masla|takleef|dard)?\s*(?:barh|zyada)|worse\s+in\s+the\s+morning)\b|صبح\s*(?:تکلیف|درد)?\s*بڑھ/i,
    englishText: "Worse in the morning",
    urduText: "صبح کے وقت زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Morning",
  },
  // Core common symptoms
  {
    pattern: /\b(sa?r\s*(?:mein|me)?\s*dard|headache|migraine)\b|سر\s*(?:میں)?\s*درد/i,
    englishText: "Headache",
    urduText: "سر درد",
    categoryHint: "chiefComplaints",
    anatomicalLocation: "Head",
    sensation: "Pain",
  },
  {
    pattern: /\b(bukhar|fever|pyrexia|temp(?:erature)?\s*high)\b|بخار/i,
    englishText: "Fever",
    urduText: "بخار",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(khushk\s*khansi|dry\s*cough)\b|خشک\s*کھانسی/i,
    englishText: "Dry cough",
    urduText: "خشک کھانسی",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Respiratory tract",
  },
  {
    pattern: /\b(balgham\s*(?:wali|ke\s*sath)?\s*khansi|productive\s*cough|wet\s*cough)\b|بلغم\s*والی\s*کھانسی/i,
    englishText: "Productive cough",
    urduText: "بلغم والی کھانسی",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Respiratory tract",
  },
  {
    pattern: /\b(khansi|cough)\b|کھانسی/i,
    englishText: "Cough",
    urduText: "کھانسی",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Respiratory tract",
  },
  {
    pattern: /\b(matli|jee\s*matlana|nausea)\b|متلی/i,
    englishText: "Nausea",
    urduText: "متلی",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(ulti|qay|vomit(?:ing)?)\b|الٹی|قے/i,
    englishText: "Vomiting",
    urduText: "الٹی",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(p(?:ai|e)t\s*(?:mein|me)?\s*dard|abdominal\s*pain|stomach\s*pain|stomachache)\b|پیٹ\s*(?:میں)?\s*درد/i,
    englishText: "Abdominal pain",
    urduText: "پیٹ درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Abdomen",
    sensation: "Pain",
  },
  {
    pattern: /\b(kamar\s*(?:mein|me)?\s*dard|back\s*pain|backache)\b|کمر\s*درد/i,
    englishText: "Back pain",
    urduText: "کمر درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Back",
    sensation: "Pain",
  },
  {
    pattern: /\b(joron\s*(?:ka|mein)\s*dard|joint\s*pain|arthralgia)\b|جوڑوں\s*کا\s*درد/i,
    englishText: "Joint pain",
    urduText: "جوڑوں کا درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Joints",
    sensation: "Pain",
  },
  {
    pattern: /\b(seene\s*(?:mein|me)\s*dard|chest\s*pain)\b|سینے\s*میں\s*درد/i,
    englishText: "Chest pain",
    urduText: "سینے میں درد",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Chest",
    sensation: "Pain",
  },
  {
    pattern: /\b(saans\s*(?:phoolna|lene\s*mein\s*takleef)|shortness\s*of\s*breath|dyspnea|breathlessness)\b|سانس\s*پھولنا/i,
    englishText: "Shortness of breath",
    urduText: "سانس پھولنا",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Chest / Lungs",
  },
  {
    pattern: /\b(zuka?am|naak\s*behna|runny\s*nose|coryza)\b|زکام|ناک\s*بہنا/i,
    englishText: "Runny nose / coryza",
    urduText: "زکام",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Nose",
  },
  {
    pattern: /\b(naak\s*band|nasal\s*congestion|blocked\s*nose)\b|ناک\s*بند/i,
    englishText: "Nasal congestion",
    urduText: "ناک بند ہونا",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Nose",
  },
  {
    pattern: /\b(chakkar|dizziness|vertigo|giddiness)\b|چکر/i,
    englishText: "Dizziness / vertigo",
    urduText: "چکر آنا",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(qabz|constipation)\b|قبض/i,
    englishText: "Constipation",
    urduText: "قبض",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(dast|loose\s*motions?|diarrhea)\b|اسہال|دست/i,
    englishText: "Diarrhea",
    urduText: "اسہال",
    categoryHint: "clinicalSymptoms",
  },
  {
    pattern: /\b(teza?abiyat|seene\s*mein\s*jalan|acidity|heartburn)\b|تیزابیت/i,
    englishText: "Acidity / heartburn",
    urduText: "تیزابیت",
    categoryHint: "clinicalSymptoms",
    sensation: "Burning",
  },
  // General symptoms
  {
    pattern: /\b(kamzori|thakan|thakawat|weakness|fatigue|exhaustion)\b|کمزوری|تھکاوٹ/i,
    englishText: "Weakness / fatigue",
    urduText: "کمزوری",
    categoryHint: "generalSymptoms",
  },
  {
    pattern: /\b(pyas\s*(?:zyada|bohat)|excessive\s*thirst|increased\s*thirst|thirsty)\b|زیادہ\s*پیاس/i,
    englishText: "Increased thirst",
    urduText: "زیادہ پیاس",
    categoryHint: "generalSymptoms",
  },
  {
    pattern: /\b(pyas\s*(?:kam|nahi)|thirstless|no\s*thirst|absence\s*of\s*thirst)\b|پیاس\s*نہ\s*لگنا/i,
    englishText: "Thirstlessness",
    urduText: "پیاس کی کمی",
    categoryHint: "generalSymptoms",
  },
  {
    pattern: /\b(bhook\s*(?:kam|nahi|na\s*lagna)|loss\s*of\s*appetite|poor\s*appetite|anorexia)\b|بھوک\s*کی\s*کمی/i,
    englishText: "Loss of appetite",
    urduText: "بھوک کی کمی",
    categoryHint: "generalSymptoms",
  },
  {
    pattern: /\b(neend\s*(?:nahi|kam|na\s*aana)|insomnia|sleeplessness|poor\s*sleep)\b|نیند\s*نہ\s*آنا/i,
    englishText: "Insomnia / disturbed sleep",
    urduText: "نیند کی کمی",
    categoryHint: "generalSymptoms",
  },
  // Mental & emotional
  {
    pattern: /\b(ghabrahat|anxiety|anxious|worry|pareshani)\b|گھبراہٹ|پریشانی/i,
    englishText: "Anxiety",
    urduText: "گھبراہٹ",
    categoryHint: "mentalEmotionalSymptoms",
  },
  {
    pattern: /\b(be\s*chaini|bechaini|restlessness|restless)\b|بے\s*چینی/i,
    englishText: "Restlessness",
    urduText: "بے چینی",
    categoryHint: "mentalEmotionalSymptoms",
  },
  {
    pattern: /\b(chirchirapan|chidchidapan|irritability|irritable)\b|چڑچڑاپن/i,
    englishText: "Irritability",
    urduText: "چڑچڑاپن",
    categoryHint: "mentalEmotionalSymptoms",
  },
];

const WORD_GLOSSARY: Record<string, string> = {
  dard: "pain",
  bukhar: "fever",
  khansi: "cough",
  sujan: "swelling",
  jalan: "burning",
  kharish: "itching",
  chakkar: "dizziness",
  kamzori: "weakness",
  sar: "head",
  pait: "abdomen",
  kamar: "back",
  gala: "throat",
  gale: "throat",
  seena: "chest",
  kaan: "ear",
  aankh: "eye",
  raat: "night",
  subah: "morning",
  thandi: "cold",
  garam: "warm",
};

function fallbackNormalizeClause(clause: string): string {
  let cleaned = clause
    .replace(/\b(hota\s+hai|hoti\s+hai|ho\s+raha\s+hai|ho\s+rahi\s+hai|hai|hain)\b/gi, "")
    .replace(/[.!?۔,;:\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return clause.trim();

  // Replace standalone Roman Urdu tokens if present
  cleaned = cleaned
    .split(" ")
    .map((token) => WORD_GLOSSARY[token.toLowerCase()] ?? token)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

interface NormalizedClauseResult {
  englishText: string;
  urduText?: string | null;
  categoryHint?: IntakeCategoryKey;
  anatomicalLocation?: string | null;
  sensation?: string | null;
  modality?: string | null;
  alsoAddModality?: {
    category: "aggravatingFactors" | "relievingFactors";
    text: string;
    modality: string;
  };
}

function normalizeClinicalClause(
  clause: string,
  polarity: IntakePolarity
): NormalizedClauseResult {
  for (const rule of CLINICAL_NORMALIZATION_RULES) {
    if (rule.pattern.test(clause)) {
      const displayText =
        polarity === "ABSENT"
          ? `No ${rule.englishText.toLowerCase()}`
          : polarity === "DENIED"
            ? `Denies ${rule.englishText.toLowerCase()}`
            : rule.englishText;

      return {
        englishText: displayText,
        urduText: rule.urduText ?? null,
        categoryHint: rule.categoryHint,
        anatomicalLocation: rule.anatomicalLocation ?? null,
        sensation: rule.sensation ?? null,
        modality: rule.modality ?? null,
        alsoAddModality:
          polarity === "PRESENT" || polarity === "UNCERTAIN"
            ? rule.alsoAddModality
            : undefined,
      };
    }
  }

  const fallback = fallbackNormalizeClause(clause);
  const displayText =
    polarity === "ABSENT"
      ? `No ${fallback.toLowerCase()}`
      : polarity === "DENIED"
        ? `Denies ${fallback.toLowerCase()}`
        : fallback;

  return {
    englishText: displayText,
  };
}

function matchBestChiefComplaint(
  clause: string,
  library: ClinicalLibrarySnapshot["chiefComplaints"]
): { item: ClinicalLibrarySnapshot["chiefComplaints"][number]; confidence: IntakeConfidence } | null {
  const cNorm = norm(clause);
  if (!cNorm) return null;

  let best: ClinicalLibrarySnapshot["chiefComplaints"][number] | null = null;
  let bestScore = 0;

  for (const cc of library) {
    const candidates = [
      cc.name,
      cc.urduName || "",
      cc.transliteration || "",
      ...(cc.synonyms ? cc.synonyms.split(/[,;|]/) : []),
      ...(cc.urduAliases ? cc.urduAliases.split(/[,;|]/) : []),
      ...(cc.normalizedSearchTerms ? cc.normalizedSearchTerms.split(/[,;|]/) : []),
    ]
      .map((x) => norm(x))
      .filter((x) => x.length >= 3);

    for (const term of candidates) {
      if (cNorm === term) {
        return { item: cc, confidence: "HIGH" };
      }
      if (cNorm.includes(term) || term.includes(cNorm)) {
        const score = term.length >= 5 ? 2 : 1;
        if (score > bestScore) {
          bestScore = score;
          best = cc;
        }
      }
    }
  }

  if (!best) return null;
  return { item: best, confidence: bestScore >= 2 ? "HIGH" : "MEDIUM" };
}

function matchBestClinicalSymptom(
  clause: string,
  library: ClinicalLibrarySnapshot["clinicalSymptoms"]
): { item: ClinicalLibrarySnapshot["clinicalSymptoms"][number]; confidence: IntakeConfidence } | null {
  const cNorm = norm(clause);
  const cTokens = new Set(tokenize(clause));
  if (cTokens.size === 0) return null;

  let best: ClinicalLibrarySnapshot["clinicalSymptoms"][number] | null = null;
  let bestOverlap = 0;

  for (const sym of library) {
    const sNorm = norm(sym.englishName);
    if (cNorm === sNorm || (sNorm.length >= 5 && cNorm.includes(sNorm))) {
      return { item: sym, confidence: "HIGH" };
    }
    if (sym.urduName && clause.includes(sym.urduName.trim()) && sym.urduName.trim().length >= 3) {
      return { item: sym, confidence: "HIGH" };
    }

    const sTokens = tokenize(
      `${sym.englishName} ${sym.englishAliases || ""} ${sym.transliteration || ""} ${sym.normalizedSearchTerms || ""}`
    );
    if (sTokens.length === 0) continue;
    let hits = 0;
    for (const t of sTokens) {
      if (cTokens.has(t)) hits++;
    }
    const ratio = hits / Math.max(sTokens.length, 1);
    if (hits >= 2 && ratio >= 0.5 && ratio > bestOverlap) {
      bestOverlap = ratio;
      best = sym;
    }
  }

  if (!best) return null;
  return { item: best, confidence: bestOverlap >= 0.75 ? "HIGH" : "MEDIUM" };
}

function matchModalityFactor(
  clause: string,
  factors: Array<{ id: string; name: string; urduName?: string | null }>
): { id: string; name: string; urduName?: string | null } | null {
  const cNorm = norm(clause);
  for (const f of factors) {
    const fNorm = norm(f.name);
    if (fNorm.length >= 3) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(fNorm)}(?:$|\\s)`);
      if (re.test(cNorm)) {
        return f;
      }
    }
    if (f.urduName && clause.includes(f.urduName.trim()) && f.urduName.trim().length >= 3) {
      return f;
    }
  }
  return null;
}

const AGGRAVATION_REGEX =
  /\b(worse\s+(?:from|in|at|by|after|with|during|on)|aggravat(?:ed|es|ion)\s+(?:by|from|in|at)|worsens?\s+(?:with|in|at|from)|(?:se\s+b[ae]rh\s+(?:jata|jati|te|ti)|b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))|se\s+zyada\s+(?:hota|hoti)|takleef\s+b[ae](?:rh|dh)))\b|بڑھ\s*(?:جاتی|جاتا|تی|تا)|زیادہ\s*ہوتا|تکلیف\s*بڑھ/i;

const RELIEVING_REGEX =
  /\b(better\s+(?:from|in|at|by|after|with|during|on)|reliev(?:ed|es)\s+(?:by|from|with|after|in)|ameliorat(?:ed|ion)|improves?\s+(?:with|after|in)|(?:aaram\s+(?:aata|ata|milta|milti)|behtar\s+(?:hota|hoti)|kam\s+(?:hota|hoti)\s+hai|se\s+aaram))\b|آرام\s*(?:آتا|ملتا)|بہتر\s*(?:ہوتا|ہوتی)|کم\s*ہوتا/i;

const CONCOMITANT_REGEX =
  /\b(accompanied\s+by|associated\s+with|along\s+with|concomitant|ke\s+sa?ath|sa?ath\s+mein)\b|کے\s*ساتھ/i;

const MENTAL_EMOTIONAL_REGEX =
  /\b(anxiet(?:y|ies)|anxious|irritab(?:le|ility)|angry|anger|fear(?:ful)?|fright|sad(?:ness)?|depress(?:ed|ion)|weep(?:ing|s)|cry(?:ing)?|restless(?:ness)?|emotional|sensitive|grief|mood\s*swings|worry|ghabrahat|be\s*chaini|bechaini|chirchirapan|chidchidapan|khauf|uda?asi|gh?ussa|pareshani|tension)\b|گھبراہٹ|چڑچڑاپن|خوف|اداسی|بے\s*چینی|رونا|غصہ/i;

const GENERAL_SYMPTOM_REGEX =
  /\b(thirst(?:y|less)?|appetite|craving|desire\s+for|aversion\s+to|sleep|insomnia|sleepless|perspir(?:ation|ing)|sweat(?:ing|s)?|thermal|chilly|cold\s+sensitive|heat\s+sensitive|fatigue|weakness|exhaustion|energy\s+level|pyas|piyas|bhook|bhuk|neend|nind|thakan|thakawat|kamzori|paseena|pasina|(?:sardi|garmi)\s+lag(?:ti|ta))\b|پیاس|بھوک|نیند|پسینہ|سردی|گرمی|کمزوری|تھکاوٹ/i;

const HISTORY_CONTEXT_REGEX =
  /\b(history\s+of|past\s+history|previous(?:ly)?|diagnosed\s+with|known\s+case|k\/c\/o|taking\s+|current\s+medicin|allergic\s+to|allerg(?:y|ies)|lab|hba1c|cbc|tsh|ultrasound|x-ray|mri|ct\s+scan|biopsy|report|bp\s*[:=]?\s*\d|blood\s+pressure|diabetes|hypertension|thyroid|surgery|operated|purani\s+bimari|pehle\s+se|sugar\s+(?:hai|ki|ka|marz|patient)|dawai\s+(?:le|kha))\b|پرانی\s*بیماری|پہلے\s*سے|شوگر|بلڈ\s*پریشر|دوائی|الرجی|ٹیسٹ|رپورٹ/i;

const COMPLAINT_HINT_REGEX =
  /\b(headache|migraine|fever|cough|cold|flu|vomiting|nausea|diarrhea|constipation|acidity|gastritis|hair\s*fall|alopecia|pcos|joint\s*pain|arthritis|back\s*pain|sciatica|asthma|allergy|eczema|psoriasis|acne|insomnia|vertigo|dizziness|palpitation|pain|burning|itching|bleeding|discharge|swelling|throat|sore\s*throat|sa?r\s*dard|bukhar|khansi|zuka?am|ulti|qabz|kamar\s*dard|joron\s*ka\s*dard|chakkar|jalan|kharish|sujan|gala\s*kharab|baal\s*girna|p(?:ai|e)t\s*dard|dast)\b|سر\s*درد|بخار|کھانسی|الٹی|قے|قبض|بال\s*گرنا|جوڑوں\s*کا\s*درد|کمر\s*درد|چکر/i;

function detectConflicts(
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>
): IntakeConflictNotice[] {
  const conflicts: IntakeConflictNotice[] = [];
  const isPositive = (i: ExtractedClinicalItem) =>
    i.polarity !== "ABSENT" && i.polarity !== "DENIED";

  const all = Object.values(categories).flat().filter(isPositive);
  const joined = (items: ExtractedClinicalItem[]) =>
    items.filter(isPositive).map((i) => ({ text: norm(i.text), src: i.sourceLabel }));

  const agg = joined(categories.aggravatingFactors);
  const rel = joined(categories.relievingFactors);

  const pairs: Array<[RegExp, RegExp, string]> = [
    [/\b(heat|warm|warmth|sunlight|hot)\b/, /\b(heat|warm|warmth|sunlight|hot)\b/, "Conflicting thermal modality: heat/warmth noted as both aggravating and relieving."],
    [/\b(cold|cool|chilly)\b/, /\b(cold|cool|chilly)\b/, "Conflicting thermal modality: cold noted as both aggravating and relieving."],
    [/\b(motion|movement|walking)\b/, /\b(motion|movement|walking)\b/, "Conflicting motion modality: motion noted as both aggravating and relieving."],
    [/\b(rest|lying)\b/, /\b(rest|lying)\b/, "Conflicting rest modality: rest noted as both aggravating and relieving."],
  ];

  for (const [rA, rB, desc] of pairs) {
    const hitA = agg.find((x) => rA.test(x.text));
    const hitB = rel.find((x) => rB.test(x.text));
    if (hitA && hitB) {
      conflicts.push({
        id: makeItemId("conflict", desc, `${hitA.src}+${hitB.src}`),
        description: desc,
        sources: Array.from(new Set([hitA.src, hitB.src])),
      });
    }
  }

  const allNorm = all.map((i) => ({ text: norm(i.text), src: i.sourceLabel }));
  const thirsty = allNorm.find((x) => /\b(thirsty|increased thirst|excessive thirst)\b/.test(x.text));
  const thirstless = allNorm.find((x) => /\b(thirstless|thirstlessness|no thirst|absence of thirst)\b/.test(x.text));
  if (thirsty && thirstless) {
    conflicts.push({
      id: makeItemId("conflict", "thirst", `${thirsty.src}+${thirstless.src}`),
      description: "Conflicting thirst state: both increased thirst and thirstlessness appear in source notes.",
      sources: Array.from(new Set([thirsty.src, thirstless.src])),
    });
  }

  const left = allNorm.find((x) => /\bleft[- ]?sided?\b/.test(x.text));
  const right = allNorm.find((x) => /\bright[- ]?sided?\b/.test(x.text));
  if (left && right) {
    conflicts.push({
      id: makeItemId("conflict", "laterality", `${left.src}+${right.src}`),
      description: "Both left-sided and right-sided references detected across sources; confirm symptom laterality.",
      sources: Array.from(new Set([left.src, right.src])),
    });
  }

  return conflicts;
}

function buildSourceStreams(input: ClinicalCaseSourceInput): Array<{
  type: IntakeSourceType;
  label: string;
  text: string;
}> {
  const sourceStreams: Array<{
    type: IntakeSourceType;
    label: string;
    text: string;
  }> = [];

  if (input.voiceTranscript?.trim()) {
    sourceStreams.push({
      type: "VOICE",
      label: "Voice Narration",
      text: input.voiceTranscript.trim(),
    });
  }
  if (input.manualNotes?.trim()) {
    sourceStreams.push({
      type: "DOCTOR_NOTES",
      label: "Doctor Notes",
      text: input.manualNotes.trim(),
    });
  }
  for (const doc of input.documents || []) {
    if (doc.extractedText?.trim()) {
      sourceStreams.push({
        type: "DOCUMENT",
        label: `Doc: ${doc.fileName}`,
        text: doc.extractedText.trim(),
      });
    }
  }
  if (input.patientContext) {
    const pParts: string[] = [];
    if (input.patientContext.allergies?.trim()) {
      pParts.push(`Documented Allergies: ${input.patientContext.allergies.trim()}`);
    }
    if (input.patientContext.medicalHistory?.trim()) {
      pParts.push(`Patient Medical History: ${input.patientContext.medicalHistory.trim()}`);
    }
    if (pParts.length > 0) {
      sourceStreams.push({
        type: "PATIENT_HISTORY",
        label: "Patient Record",
        text: pParts.join("\n"),
      });
    }
  }

  return sourceStreams;
}

function buildNormalizedEnglishSummary(
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>
): string {
  const parts: string[] = [];
  const labelMap: Array<[IntakeCategoryKey, string]> = [
    ["chiefComplaints", "Chief Complaints"],
    ["clinicalSymptoms", "Clinical Symptoms"],
    ["aggravatingFactors", "Aggravating Factors"],
    ["relievingFactors", "Relieving Factors"],
    ["concomitantSymptoms", "Concomitant Symptoms"],
    ["mentalEmotionalSymptoms", "Mental & Emotional"],
    ["generalSymptoms", "General Symptoms"],
    ["medicalHistory", "Medical History"],
  ];

  for (const [key, label] of labelMap) {
    const items = categories[key];
    if (items.length > 0) {
      parts.push(`${label}: ${items.map((i) => i.text).join("; ")}`);
    }
  }

  return parts.join(". ");
}

export function extractStructuredClinicalCase(
  input: ClinicalCaseSourceInput,
  library: ClinicalLibrarySnapshot
): StructuredCaseExtraction {
  const categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]> = {
    chiefComplaints: [],
    clinicalSymptoms: [],
    aggravatingFactors: [],
    relievingFactors: [],
    concomitantSymptoms: [],
    mentalEmotionalSymptoms: [],
    generalSymptoms: [],
    medicalHistory: [],
  };

  const seenPerCategory: Record<IntakeCategoryKey, Set<string>> = {
    chiefComplaints: new Set(),
    clinicalSymptoms: new Set(),
    aggravatingFactors: new Set(),
    relievingFactors: new Set(),
    concomitantSymptoms: new Set(),
    mentalEmotionalSymptoms: new Set(),
    generalSymptoms: new Set(),
    medicalHistory: new Set(),
  };

  function pushItem(cat: IntakeCategoryKey, item: Omit<ExtractedClinicalItem, "id">) {
    const dedupeKey = norm(item.matchedName ? `${item.matchedName}|${item.polarity || "PRESENT"}` : item.text);
    if (!dedupeKey || seenPerCategory[cat].has(dedupeKey)) return;
    seenPerCategory[cat].add(dedupeKey);
    categories[cat].push({
      ...item,
      id: makeItemId(cat, item.text, item.sourceLabel),
    });
  }

  const sourceStreams = buildSourceStreams(input);
  const originalText = sourceStreams.map((s) => s.text).join("\n\n");
  const languageDetected = detectLanguage(originalText);

  const missingOrUnclear: string[] = [];
  for (const doc of input.documents || []) {
    if (doc.ocrRequired && !doc.extractedText?.trim()) {
      missingOrUnclear.push(
        `Uploaded file "${doc.fileName}" requires OCR or manual review because no readable text was extracted.`
      );
    }
  }

  for (const stream of sourceStreams) {
    const clauses = splitClauses(stream.text);

    for (const rawClause of clauses) {
      const timeContext = extractTimeContext(rawClause);

      // 1. Patient History / Documented Context (keep separate, never treat as current symptom)
      if (stream.type === "PATIENT_HISTORY" || HISTORY_CONTEXT_REGEX.test(rawClause)) {
        const isAllergy = /\ballerg/i.test(rawClause);
        const isMed = /\b(taking|medicin|tablet|capsule|rx|dawai)\b/i.test(rawClause);
        const isLab = /\b(lab|hba1c|cbc|tsh|ultrasound|x-ray|mri|ct\s+scan|report)\b/i.test(rawClause);
        pushItem("medicalHistory", {
          text: rawClause,
          normalizedText: rawClause,
          sourceText: rawClause,
          polarity: "HISTORICAL",
          timeContext,
          historicalTag: isAllergy
            ? "Allergy"
            : isMed
              ? "Current/Past Medicine"
              : isLab
                ? "Investigation / Lab"
                : "Medical History",
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: stream.type === "PATIENT_HISTORY" ? "HIGH" : "MEDIUM",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      const { polarity, confidenceOverride, strippedClause } =
        detectPolarityAndUncertainty(rawClause);
      const isNegated = polarity === "ABSENT" || polarity === "DENIED";
      const normalized = normalizeClinicalClause(strippedClause, polarity);
      const baseApproved = !isNegated;

      const resolveConfidence = (defaultConf: IntakeConfidence): IntakeConfidence =>
        confidenceOverride ?? defaultConf;

      const commonMeta = {
        normalizedText: normalized.englishText,
        urduText: normalized.urduText ?? null,
        anatomicalLocation: normalized.anatomicalLocation ?? null,
        sensation: normalized.sensation ?? null,
        modality: normalized.modality ?? null,
        polarity,
        timeContext,
        sourceText: rawClause,
        sourceType: stream.type,
        sourceLabel: stream.label,
        approved: baseApproved,
        aiClassified: true,
      };

      // If this clause also implies a modality (e.g. "nigalne se dard" -> Pain on swallowing + Worse from swallowing)
      if (normalized.alsoAddModality) {
        const modMatch =
          normalized.alsoAddModality.category === "aggravatingFactors"
            ? matchModalityFactor(normalized.alsoAddModality.text, library.aggravatingFactors)
            : matchModalityFactor(normalized.alsoAddModality.text, library.relievingFactors);
        pushItem(normalized.alsoAddModality.category, {
          text: normalized.alsoAddModality.text,
          normalizedText: normalized.alsoAddModality.text,
          urduText: normalized.urduText ?? null,
          matchedId: modMatch?.id ?? null,
          matchedName: modMatch?.name ?? null,
          modality: normalized.alsoAddModality.modality,
          polarity,
          timeContext,
          sourceText: rawClause,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: resolveConfidence(modMatch ? "HIGH" : "MEDIUM"),
          approved: baseApproved,
          aiClassified: true,
        });
      }

      // 2. Aggravating Factors (Modalities)
      const aggMatch =
        matchModalityFactor(normalized.englishText, library.aggravatingFactors) ||
        matchModalityFactor(rawClause, library.aggravatingFactors);
      if (
        normalized.categoryHint === "aggravatingFactors" ||
        AGGRAVATION_REGEX.test(rawClause) ||
        AGGRAVATION_REGEX.test(normalized.englishText) ||
        (aggMatch && !RELIEVING_REGEX.test(rawClause))
      ) {
        pushItem("aggravatingFactors", {
          ...commonMeta,
          text: normalized.englishText,
          matchedId: aggMatch?.id ?? null,
          matchedName: aggMatch?.name ?? null,
          urduText: aggMatch?.urduName ?? normalized.urduText ?? null,
          confidence: resolveConfidence(aggMatch ? "HIGH" : "MEDIUM"),
        });
        continue;
      }

      // 3. Relieving Factors (Modalities)
      const relMatch =
        matchModalityFactor(normalized.englishText, library.relievingFactors) ||
        matchModalityFactor(rawClause, library.relievingFactors);
      if (
        normalized.categoryHint === "relievingFactors" ||
        RELIEVING_REGEX.test(rawClause) ||
        RELIEVING_REGEX.test(normalized.englishText) ||
        relMatch
      ) {
        pushItem("relievingFactors", {
          ...commonMeta,
          text: normalized.englishText,
          matchedId: relMatch?.id ?? null,
          matchedName: relMatch?.name ?? null,
          urduText: relMatch?.urduName ?? normalized.urduText ?? null,
          confidence: resolveConfidence(relMatch ? "HIGH" : "MEDIUM"),
        });
        continue;
      }

      // 4. Concomitant Symptoms
      if (CONCOMITANT_REGEX.test(rawClause)) {
        const cleaned =
          rawClause.replace(CONCOMITANT_REGEX, "").replace(/^[,:\s-]+/, "").trim() ||
          rawClause;
        const normConc = normalizeClinicalClause(
          detectPolarityAndUncertainty(cleaned).strippedClause,
          polarity
        );
        pushItem("concomitantSymptoms", {
          ...commonMeta,
          text: normConc.englishText,
          normalizedText: normConc.englishText,
          urduText: normConc.urduText ?? null,
          confidence: resolveConfidence("MEDIUM"),
        });
        continue;
      }

      // 5. Mental & Emotional Symptoms (only if explicitly described)
      if (
        normalized.categoryHint === "mentalEmotionalSymptoms" ||
        MENTAL_EMOTIONAL_REGEX.test(rawClause) ||
        MENTAL_EMOTIONAL_REGEX.test(normalized.englishText)
      ) {
        pushItem("mentalEmotionalSymptoms", {
          ...commonMeta,
          text: normalized.englishText,
          confidence: resolveConfidence("HIGH"),
        });
        continue;
      }

      // 6. General Symptoms (only if explicitly documented)
      if (
        normalized.categoryHint === "generalSymptoms" ||
        GENERAL_SYMPTOM_REGEX.test(rawClause) ||
        GENERAL_SYMPTOM_REGEX.test(normalized.englishText)
      ) {
        pushItem("generalSymptoms", {
          ...commonMeta,
          text: normalized.englishText,
          confidence: resolveConfidence("HIGH"),
        });
        continue;
      }

      // 7. Chief Complaints vs Clinical Symptoms matching
      const ccMatch = isNegated
        ? null
        : matchBestChiefComplaint(normalized.englishText, library.chiefComplaints) ||
          matchBestChiefComplaint(rawClause, library.chiefComplaints);
      const symMatch =
        matchBestClinicalSymptom(normalized.englishText, library.clinicalSymptoms) ||
        matchBestClinicalSymptom(rawClause, library.clinicalSymptoms);

      if (ccMatch && !isNegated) {
        pushItem("chiefComplaints", {
          ...commonMeta,
          text: ccMatch.item.name,
          urduText: ccMatch.item.urduName || normalized.urduText || null,
          matchedId: ccMatch.item.id,
          matchedName: ccMatch.item.name,
          isNewCandidate: false,
          confidence: resolveConfidence(ccMatch.confidence),
        });
        if (!symMatch && normalized.categoryHint === "chiefComplaints") {
          continue;
        }
      }

      if (symMatch) {
        pushItem("clinicalSymptoms", {
          ...commonMeta,
          text: normalized.englishText,
          urduText: symMatch.item.urduName || normalized.urduText || null,
          matchedId: symMatch.item.id,
          matchedName: symMatch.item.englishName,
          confidence: resolveConfidence(symMatch.confidence),
        });
        continue;
      }

      if (
        !isNegated &&
        (normalized.categoryHint === "chiefComplaints" ||
          (COMPLAINT_HINT_REGEX.test(rawClause) && rawClause.split(/\s+/).length <= 4)) &&
        !ccMatch
      ) {
        pushItem("chiefComplaints", {
          ...commonMeta,
          text: normalized.englishText,
          matchedId: null,
          matchedName: null,
          isNewCandidate: true,
          confidence: resolveConfidence("LOW"),
        });
      } else {
        pushItem("clinicalSymptoms", {
          ...commonMeta,
          text: normalized.englishText,
          matchedId: null,
          matchedName: null,
          confidence: resolveConfidence(stream.type === "DOCUMENT" ? "MEDIUM" : "HIGH"),
        });
      }
    }
  }

  if (
    categories.chiefComplaints.length === 0 &&
    categories.clinicalSymptoms.length === 0 &&
    categories.medicalHistory.length === 0
  ) {
    missingOrUnclear.push(
      "No clear primary complaints or clinical symptoms were detected. Review or add clinical details before remedy analysis."
    );
  }

  const conflicts = detectConflicts(categories);
  const summaryParts = sourceStreams.map((s) => `[${s.label}]\n${s.text}`);
  const normalizedEnglish = buildNormalizedEnglishSummary(categories);

  return {
    engine: "HOMEORX_BILINGUAL_NLP",
    originalText,
    normalizedEnglish: normalizedEnglish || originalText,
    languageDetected,
    extractionProvider: "HOMEORX_MULTILINGUAL_NLP",
    llmConfigured: isLlmProviderConfigured(),
    consolidatedSummary: summaryParts.join("\n\n"),
    categories,
    conflicts,
    missingOrUnclear,
  };
}

function mapSourceLabelToType(label?: string): IntakeSourceType {
  const lower = (label || "").toLowerCase();
  if (lower.includes("voice")) return "VOICE";
  if (lower.includes("doctor")) return "DOCTOR_NOTES";
  if (lower.includes("doc")) return "DOCUMENT";
  if (lower.includes("record") || lower.includes("history")) return "PATIENT_HISTORY";
  return "VOICE";
}

function mapLlmItemToLibrary(
  cat: IntakeCategoryKey,
  item: LlmExtractedItem,
  library: ClinicalLibrarySnapshot
): ExtractedClinicalItem {
  const polarity: IntakePolarity = item.polarity || "PRESENT";
  const isNegated = polarity === "ABSENT" || polarity === "DENIED";
  const sourceLabel = item.sourceLabel || "Voice Narration";
  const sourceType = mapSourceLabelToType(sourceLabel);

  let matchedId: string | null = null;
  let matchedName: string | null = null;
  let urduText: string | null = item.urduText ?? null;
  let isNewCandidate = false;
  let confidence: IntakeConfidence =
    polarity === "UNCERTAIN" ? "LOW" : item.confidence || "HIGH";

  if (!isNegated) {
    if (cat === "chiefComplaints") {
      const cc = matchBestChiefComplaint(item.text, library.chiefComplaints);
      if (cc) {
        matchedId = cc.item.id;
        matchedName = cc.item.name;
        urduText = cc.item.urduName || urduText;
        if (polarity !== "UNCERTAIN") confidence = cc.confidence;
      } else {
        isNewCandidate = true;
      }
    } else if (cat === "clinicalSymptoms") {
      const sym = matchBestClinicalSymptom(item.text, library.clinicalSymptoms);
      if (sym) {
        matchedId = sym.item.id;
        matchedName = sym.item.englishName;
        urduText = sym.item.urduName || urduText;
        if (polarity !== "UNCERTAIN") confidence = sym.confidence;
      }
    } else if (cat === "aggravatingFactors") {
      const agg = matchModalityFactor(item.text, library.aggravatingFactors);
      if (agg) {
        matchedId = agg.id;
        matchedName = agg.name;
        urduText = agg.urduName || urduText;
      }
    } else if (cat === "relievingFactors") {
      const rel = matchModalityFactor(item.text, library.relievingFactors);
      if (rel) {
        matchedId = rel.id;
        matchedName = rel.name;
        urduText = rel.urduName || urduText;
      }
    }
  }

  return {
    id: makeItemId(cat, item.text, sourceLabel),
    text: item.text,
    normalizedText: item.text,
    urduText,
    matchedId,
    matchedName,
    isNewCandidate,
    anatomicalLocation: item.anatomicalLocation ?? null,
    sensation: item.sensation ?? null,
    modality: item.modality ?? null,
    polarity,
    timeContext: item.timeContext ?? null,
    sourceText: item.sourceText || item.text,
    sourceType,
    sourceLabel,
    confidence,
    approved: !isNegated,
    aiClassified: true,
  };
}

export async function analyzeClinicalCaseWithOptionalLlm(
  input: ClinicalCaseSourceInput,
  library: ClinicalLibrarySnapshot
): Promise<StructuredCaseExtraction> {
  const llmResult = await tryExtractWithConfiguredLlm(input);
  if (!llmResult) {
    return extractStructuredClinicalCase(input, library);
  }

  const sourceStreams = buildSourceStreams(input);
  const originalText = sourceStreams.map((s) => s.text).join("\n\n");
  const summaryParts = sourceStreams.map((s) => `[${s.label}]\n${s.text}`);

  const categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]> = {
    chiefComplaints: llmResult.payload.chiefComplaints.map((i) =>
      mapLlmItemToLibrary("chiefComplaints", i, library)
    ),
    clinicalSymptoms: llmResult.payload.clinicalSymptoms.map((i) =>
      mapLlmItemToLibrary("clinicalSymptoms", i, library)
    ),
    aggravatingFactors: llmResult.payload.aggravatingFactors.map((i) =>
      mapLlmItemToLibrary("aggravatingFactors", i, library)
    ),
    relievingFactors: llmResult.payload.relievingFactors.map((i) =>
      mapLlmItemToLibrary("relievingFactors", i, library)
    ),
    concomitantSymptoms: llmResult.payload.concomitantSymptoms.map((i) =>
      mapLlmItemToLibrary("concomitantSymptoms", i, library)
    ),
    mentalEmotionalSymptoms: llmResult.payload.mentalEmotionalSymptoms.map((i) =>
      mapLlmItemToLibrary("mentalEmotionalSymptoms", i, library)
    ),
    generalSymptoms: llmResult.payload.generalSymptoms.map((i) =>
      mapLlmItemToLibrary("generalSymptoms", i, library)
    ),
    medicalHistory: llmResult.payload.medicalHistory.map((i) =>
      mapLlmItemToLibrary("medicalHistory", i, library)
    ),
  };

  const missingOrUnclear = [...llmResult.payload.missingOrUnclear];
  for (const doc of input.documents || []) {
    if (doc.ocrRequired && !doc.extractedText?.trim()) {
      missingOrUnclear.push(
        `Uploaded file "${doc.fileName}" requires OCR or manual review because no readable text was extracted.`
      );
    }
  }

  return {
    engine: "AI_ENHANCED",
    originalText,
    normalizedEnglish: llmResult.payload.normalizedEnglish,
    languageDetected: llmResult.payload.languageDetected,
    extractionProvider: llmResult.provider,
    llmConfigured: true,
    consolidatedSummary: summaryParts.join("\n\n"),
    categories,
    conflicts: detectConflicts(categories),
    missingOrUnclear,
  };
}
