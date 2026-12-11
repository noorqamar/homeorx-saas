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

export type IntakeItemStatus =
  | "PROPOSED"
  | "DOCTOR_EDITED"
  | "APPROVED"
  | "REJECTED"
  | "UNCERTAIN";

export type RepertoryMatchClassification =
  | "EXACT"
  | "STRONG_SEMANTIC"
  | "POSSIBLE"
  | "NO_MATCH";

export type LanguageDetected =
  | "english"
  | "urdu"
  | "roman-urdu"
  | "punjabi"
  | "hindi"
  | "mixed";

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

export interface RepertoryMatchCandidate {
  rubricId: string;
  rubricTitle: string;
  chapter: string;
  classification: Exclude<RepertoryMatchClassification, "NO_MATCH">;
  sourceBook: string;
  pageNumber?: number | null;
  supportingEvidence: string;
  relatedMedicines?: string[];
  confidence: IntakeConfidence;
  sourceKind: "REPERTORY_RUBRIC" | "KNOWLEDGE_ENTRY";
}

export interface ExtractedClinicalItem {
  id: string;
  text: string;
  normalizedText?: string;
  urduText?: string | null;
  matchedId?: string | null;
  matchedName?: string | null;
  libraryCategory?: string | null;
  isNewCandidate?: boolean;
  historicalTag?: string | null;
  anatomicalLocation?: string | null;
  sensation?: string | null;
  modality?: string | null;
  polarity?: IntakePolarity;
  status?: IntakeItemStatus;
  timeContext?: string | null;
  timeModality?: { period: string; direction: "AGGRAVATION" | "AMELIORATION" } | null;
  linkedToSymptom?: string | null;
  sourceText?: string;
  sourceType: IntakeSourceType;
  sourceLabel: string;
  confidence: IntakeConfidence;
  approved: boolean;
  aiClassified: boolean;
  repertoryMatches?: RepertoryMatchCandidate[];
  repertoryMatchStatus?: RepertoryMatchClassification;
  acceptedRubricId?: string | null;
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
    category?: string | null;
    urduName?: string | null;
  }>;
  relievingFactors: Array<{
    id: string;
    name: string;
    category?: string | null;
    urduName?: string | null;
  }>;
  repertoryRubrics?: Array<{
    id: string;
    section: string;
    rubric: string;
    source?: string | null;
    relatedMedicines?: string | null;
  }>;
  knowledgeEntries?: Array<{
    id: string;
    categoryName: string;
    subcategory?: string | null;
    title: string;
    symptom: string;
    originalText: string;
    sourcePage: number;
    sourceTitle?: string | null;
    remedies?: string[];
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
const GURMUKHI_SCRIPT_REGEX = /[\u0A00-\u0A7F]/;
const DEVANAGARI_SCRIPT_REGEX = /[\u0900-\u097F]/;
const ROMAN_URDU_MARKER_REGEX =
  /\b(hai|hain|hota|hoti|hote|tha|thi|the|nahi|nahin|naheen|aur|jiska|jisko|jinke|mein|main|se|ko|ka|ki|ke|barh|jata|jati|aaram|milta|milti|dard|bukhar|khansi|gala|gale|kharab|thandi|thanda|garam|cheezen|khane|peene|pine|nigalne|masla|takleef|kamzori|chakkar|matli|ulti|qabz|neend|pyas|bhook|shayad|lekin|magar|sath|saath|raat|subah|din|mareez|patient\s+hai)\b/gi;
const ENGLISH_CLINICAL_MARKER_REGEX =
  /\b(patient|denies|fever|cough|headache|pain|throat|swallowing|worse|better|nausea|vomiting|weakness|dizziness|anxiety|restlessness|thirst|appetite|sleep|maybe|probably|history|allergic|cold|warm|night|morning|abdomen|abdominal|chest|breathing)\b/gi;

export function detectLanguage(text: string): LanguageDetected {
  const trimmed = text.trim();
  if (!trimmed) return "english";

  const hasUrduScript = URDU_SCRIPT_REGEX.test(trimmed);
  const hasGurmukhiScript = GURMUKHI_SCRIPT_REGEX.test(trimmed);
  const hasDevanagariScript = DEVANAGARI_SCRIPT_REGEX.test(trimmed);
  const romanMatches = trimmed.match(ROMAN_URDU_MARKER_REGEX) || [];
  const englishMatches = trimmed.match(ENGLISH_CLINICAL_MARKER_REGEX) || [];

  if (hasGurmukhiScript) {
    return hasUrduScript || hasDevanagariScript || englishMatches.length > 1
      ? "mixed"
      : "punjabi";
  }

  if (hasDevanagariScript) {
    return hasUrduScript || hasGurmukhiScript || englishMatches.length > 1
      ? "mixed"
      : "hindi";
  }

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
  /^(?:in\s+addition|moreover|furthermore|additionally|besides|also|actually|you\s+know|basically|well|listen|okay|ok|acha|accha|jee|ji|haan\s+ji)\s*,?\s*/i,
  /^(?:اچھا(?:\s+جی)?|جی(?:\s+ہاں)?|ہاں\s+جی)\s*[،,]?\s*/,
  /^ایک\s+مریض\s+ہے(?:\s+(?:جسے|جس\s*(?:کو|کا|کی|کے)))?\s*/,
  /^(?:there\s+is\s+(?:a|one)\s+patient(?:\s+(?:who|that|with))?|i\s+have\s+(?:a|one)\s+patient(?:\s+(?:who|that|with))?|a\s+patient\s+(?:has\s+come|came|is\s+here)(?:\s+(?:with|who|complaining\s+of))?)\s*,?\s*/i,
  /^(?:the\s+patient\s+is\s+(?:saying|telling|reporting)(?:\s+that)?)\s*,?\s*/i,
  /^[a-z\u0600-\u06ff\s.'-]{1,50}\bpatient\s+(?:hai|hain|he|hy)\s*$/i,
  /^(?:mareez|mureez|patient)\s+(?:ka\s+naam\s+[a-z\s.'-]+\s*)?(?:ko|ka|ki|ke|hai|hain)?\s*$/i,
  /^(?:patient|mareez|mureez)\s+(?:ko|ka|ki|ke)\s+/i,
  /^(?:he|she|they|the\s+patient)\s+(?:has\s+(?:a|an)?|have|is\s+having|develops?\s+(?:a|an)?|experiences?|complains?\s+of|presents?\s+with|reports?)\s+/i,
  /^(?:the\s+patient(?:'s)?)\s+/i,
  /^(?:jiska|jisko|jinke|unka|unki|unhe|usko|uska|iski|iska)\s+/i,
  /^(?:اور|لیکن|مگر|جبکہ)\s+/,
];

const PURE_CONNECTOR_CLAUSE_REGEX =
  /^(?:and|or|but|also|plus|with|in\s+addition|moreover|furthermore|additionally|besides|actually|you\s+know|basically|well|acha|accha|jee|ji|haan\s+ji|there\s+is\s+(?:a|one)\s+patient|i\s+have\s+(?:a|one)\s+patient|a\s+patient\s+(?:has\s+come|came|is\s+here)|the\s+patient\s+is\s+(?:saying|telling|reporting)|the\s+patient(?:\s+also)?|the\s+pain(?:\s+is)?|pain\s+is|it\s+is|patient|mareez|اچھا(?:\s+جی)?|جی(?:\s+ہاں)?|ہاں\s+جی|ایک\s+مریض\s+ہے)\.?$/i;

function stripFillerIntro(clause: string): string {
  let cleaned = clause.replace(/^[-•*\d.)\s]+/, "").trim();
  for (let pass = 0; pass < 3; pass++) {
    const before = cleaned;
    for (const pattern of FILLER_INTRO_PATTERNS) {
      cleaned = cleaned.replace(pattern, "").trim();
    }
    if (cleaned === before) break;
  }
  return cleaned;
}

const META_INTENT_STRIP_PATTERNS: RegExp[] = [
  /(^|[.!?۔\n]\s*)(?:actually|you\s+know|basically|well)\s*[,.]?\s*/gi,
  /(^|[.!?۔\n]\s*)(?:اچھا(?:\s+جی)?|جی(?:\s+ہاں)?|ہاں\s+جی)(?:\s*[،,]?\s*|\s+)/g,
  /\b(?:to\s+)?(?:uske|iske|unke|is\s+ke|us\s+ke)\s+liye\s+(?:koi\s+)?(?:homeopathic\s+)?(?:medicine|dawa|dawai|remedy)\s+(?:suggest\s+(?:karni|karna|karein|karen|karo|kar\s+dein)|bata(?:yein|en|ye|dein)?)\s*(?:hai)?\b/gi,
  /\b(?:please\s+)?(?:suggest|recommend)\s+(?:a\s+|some\s+)?(?:homeopathic\s+)?(?:medicine|remedy|dawa|dawai)\b/gi,
  /\b(?:homeopathic\s+)?(?:medicine|dawa|dawai|remedy)\s+(?:suggest\s+(?:karni|karna|karein|karen|karo)|bata(?:yein|en|ye|dein)?)\s*(?:hai)?\b/gi,
  /(?:اس\s*کے\s*لیے\s*)?(?:ہومیوپیتھک\s*)?(?:دوا|دوائی|میڈیسن)\s*(?:بتائیں|تجویز\s*کریں)/g,
  /\b(?:to\s+)?(?:uske|iske|unke)\s+liye\s*$/gi,
];

const NARRATIVE_TRANSLATION_RULES: Array<[RegExp, string]> = [
  // Patient framing & speech-recognition artifact cleanup (Urdu, Roman Urdu, Punjabi, Roman Punjabi)
  [/(^|[.!?۔]\s*)(?:اچھا(?:\s+جی)?|جی(?:\s+ہاں)?|ہاں\s+جی)(?:\s*[،,]?\s*|\s+)/g, "$1"],
  [/ایک\s+مریض\s+ہے\s+جس\s+کا\s+گلا\s+ٹھنڈی\s+ہوا\s+لگنے\s+سے\s+خراب\s+ہو\s+جاتا\s+ہے/g, "The patient develops a sore throat after exposure to cold air"],
  [/ایک\s+مریض\s+ہے\s+(?:جسے|جس\s*(?:کو|کا|کی|کے))\s+/g, "The patient "],
  [/ایک\s+مریض\s+ہے(?:\s*[۔.،,]\s*|\s*$)/g, "$1"],
  [/\b(?:there\s+is\s+(?:a|one)\s+patient(?:\s+(?:who|that))?|i\s+have\s+(?:a|one)\s+patient(?:\s+(?:who|that))?|a\s+patient\s+(?:has\s+come|came|is\s+here)\s+(?:with|who|complaining\s+of)|the\s+patient\s+is\s+(?:saying|telling|reporting)(?:\s+that)?)\s+/gi, "The patient "],
  [/مریض\s+(?:کو|کا|کی|کے)\s+/g, "the patient "],
  [/ٹھنڈی\s*ہوا\s*لگنے\s*سے\s*(?:اس\s*کا|ان\s*کا|مریض\s*کا)?\s*گلا\s*خراب\s*ہو\s*جاتا\s*ہے/g, "exposure to cold air causes a sore throat"],
  [/فلو\s+شروع\s+ہو\s+جاتا\s+ہے/g, "develops flu"],
  [/\b(?:ek|aik|ikk?)\s+patient\s+hai\s+jisk[aeo]\s+(?:na\s+)?/gi, "The patient "],
  [/\bpatient\s+at\s+cold\s+weather\s+can\s+there\b/gi, "The patient during cold weather"],
  [/\bcan\s+there\b/gi, "in"],
  [/\b(?:iske|is\s+ke)\s+ala+va\b|\bاس\s*کے\s*علاوہ\b/gi, ". In addition,"],
  [/\bjo\s+hai\s+na\b|\bjo\s+hai\b/gi, " "],
  [/\b(?:usko|unko|unhein|unhe|isko|ohnu|ehnu|patient\s+ko|mareez\s+ko|mureez\s+ko)\b/gi, " the patient "],
  [/\b(?:patient|mareez|mureez)\s+(?:ka|ki|ke|da|di|de)\s+/gi, "the patient's "],
  [/\b(?:woh|wo|vah|oh)\s+start\s+ho\s+jata\s+hai\b/gi, "throat discomfort starts"],
  [/\b(?:woh|wo|vah)\b/gi, " "],
  [/\buska\s+gala\s+kharab\s+ho\s+jata\s+hai\b/gi, "causes a sore throat"],
  [/\bstart\s+ho\s+(?:jata|jati)\s+hai\b/gi, "starts"],

  // Negated phrases (run BEFORE positive symptom rules)
  [/\b(?:bukhar|fever)(?:\s+bilkul)?\s+nahi(?:n)?(?:\s+hota)?(?:\s+hai)?\b|بخار\s*نہیں\s*(?:ہے)?/gi, "no fever"],
  [/\b(?:pyas|piyas)(?:\s+bilkul)?\s+(?:kam|nahi(?:n)?)(?:\s+lagti)?(?:\s+hai)?\b|پیاس\s*(?:نہ\s*لگنا|کم\s*لگتی\s*ہے|نہیں)/gi, "thirstlessness"],
  [/\b(?:bhook|bhuk)(?:\s+bilkul)?\s+(?:kam|nahi(?:n)?)(?:\s+lagti)?(?:\s+hai)?\b|بھوک\s*(?:نہ\s*لگنا|کم|نہیں)/gi, "loss of appetite"],
  [/\b(?:neend|nind)\s+(?:nahi(?:n)?\s+aati|kharab\s+hai|kam\s+aati\s+hai)\b|نیند\s*نہ\s*آنا/gi, "disturbed sleep"],
  [/\b([a-z]+)(?:\s+bilkul)?\s+nahi(?:n)?\s+(?:hota|hoti|hai|hain)\b/gi, "no $1"],

  // Uncertainty markers
  [/\bshayad\b|شاید/gi, "possibly"],
  [/\b(?:ho\s+sakta\s+hai|mumkin\s+hai|lagta\s+hai)\b|ممکن\s*ہے|لگتا\s*ہے/gi, "possibly"],

  // Throat & swallowing (Urdu script + Roman Urdu + Punjabi)
  [/گلے\s*میں\s*(?:خراش|خارش)\s*(?:بھی\s*)?(?:محسوس\s*(?:ہوتی|ہوتا)\s*(?:ہے|ہیں))?/g, "the patient also experiences irritation in the throat"],
  [/گلا\s+خراب\s+ہو\s+جاتا\s+ہے/g, "develops a sore throat"],
  [/\bgala\s+kharab\s+ho\s+jata\s+hai\b/gi, "develops a sore throat"],
  [/\bgala\s+(?:kharab|dukhda)(?:\s+ho\s+raha)?(?:\s+(?:hai|ae|ey))?\b|گلا\s*خراب(?:\s*ہے)?/gi, "sore throat"],
  [/\bgale\s+(?:mein|me|main|vich)\s+dard\s+(?:hota\s+)?(?:hai|ae)?\b|\bgala\s+dard\b|گلے\s*میں\s*درد/gi, "throat pain"],
  [/\bthe\s+patient\s+nigalne\s+(?:se|mein|me)\s+dard\s+(?:hota\s+)?(?:hai)?\b/gi, "The patient experiences pain on swallowing"],
  [/\bnigalne\s+(?:se|mein|me|naal)\s+dard\s+(?:hota\s+)?(?:hai)?\b|نگلنے\s*سے\s*درد/gi, "pain on swallowing"],

  // Sour food, cold weather, meals, menstruation, time modalities (Urdu, Roman Urdu, Punjabi)
  [/کھٹی\s*چیزیں\s*کھانے\s*سے\s*(?:تکلیف|درد|مسئلہ|علامات)?\s*بڑھ\s*(?:جاتی|جاتا)\s*(?:ہے|ہیں)?/g, "consuming sour foods worsens the discomfort"],
  [/\bkhatt[aei]\s+chee?z(?:en|ein|an|on)|khatt[aei]\s+chijen\s+khane\s+se\b|\bkhatt[aei]\s+khane\s+se\b|کھٹی\s*چیزیں\s*کھانے\s*سے/gi, "consuming sour foods aggravates"],
  [/(?<!during\s)\b(?:thand[aei]\s+mausam|cold\s+weather)\s+(?:mein|me|vich|ke\s+andar|nu)?\b|سرد\s*موسم\s*میں/gi, "during cold weather"],
  [/\bshaam\s+(?:ko|nu|ke\s+waqt)\s+(?:takleef|dard|masla)?\s*(?:zyada|b[ae](?:rh|dh)|wadh)(?:\s+(?:ho\s+jati|hota|jata|janda))?\s*(?:hai|ae)?\b|شام\s*کو\s*(?:تکلیف\s*)?(?:زیادہ|بڑھ)/gi, "worse in the evening"],
  [/\bsubah\s+(?:ko\s+|nu\s+)?(?:dard|takleef|masla)?\s*kam\s+(?:hota|hoti|hunda)\s*(?:hai|ae)?\b|صبح\s*(?:درد\s*)?کم\s*ہوتا\s*ہے/gi, "pain decreases in the morning"],
  [/\b(?:dard|takleef|masla)\s+kam\s+(?:hota|hoti|ho\s+jata)\s*(?:hai)?\b/gi, "symptoms improve"],
  [/\braat\s+(?:ko|nu)\s+(?:dard\s+)?(?:b[ae](?:rh|dh)|wadh)(?:ta|ti|\s+(?:jata|jati|janda))?\s*(?:hai|ae)?\b/gi, "worsens at night"],
  [/\bkhane\s+ke\s+baad\b|کھانے\s*کے\s*بعد/gi, "after eating"],
  [/\bkhane\s+se\s+pehle\b|کھانے\s*سے\s*پہلے/gi, "before eating"],
  [/\bmahwari\s+(?:ke\s+dauran|mein)\b|ماہواری\s*کے\s*دوران/gi, "during menstruation"],

  // Cold / Warm / Light / Dark / Time / Motion modalities (Urdu script + Roman Urdu)
  [/\bagar\s+thandi\s+hawa\s+(?:pade|pare|lage|lagti\s+hai|chale)\b/gi, "after exposure to cold air"],
  [/ٹھنڈی\s*ہوا\s*لگنے\s*سے/g, "after exposure to cold air"],
  [/\bthandi\s+hawa\s+(?:pade|pare|lagne\s+se|se)\b|ٹھنڈی\s*ہوا/gi, "worse from exposure to cold air"],
  [
    /\bthandi\s+chee?z(?:en|ein|on)?\s+khane\s+se\s+(?:masla|takleef|dard|halat)?\s*(?:b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))|zyada\s+(?:hota|hoti))\s*(?:hai)?\b|ٹھنڈی\s*چیزیں\s*کھانے\s*سے/gi,
    "worse from consuming cold food or drinks",
  ],
  [
    /ٹھنڈا\s*پانی\s*پینے\s*سے\s*(?:درد|تکلیف|مسئلہ)?\s*بڑھ\s*(?:جاتا|جاتی)\s*(?:ہے)?/g,
    "the pain is aggravated by drinking cold water",
  ],
  [
    /\bthanda\s+pani\s+(?:peene|pine)\s+se\s+(?:masla|takleef|dard)?\s*(?:b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))|zyada\s+(?:hota|hoti))?\s*(?:hai)?\b|ٹھنڈا\s*پانی\s*پینے\s*سے/gi,
    "worse from cold drinks",
  ],
  [
    /گرم\s*پانی\s*پینے\s*سے\s*آرام\s*(?:آتا|ملتا)\s*(?:ہے)?/g,
    "drinking warm water provides relief",
  ],
  [
    /\bgaram\s+pani\s+(?:peene|pine)?\s*se\s+(?:kuch\s+)?aa?raa?m\s+(?:milta|milti|aata|ata)\s*(?:hai)?\b|گرم\s*پانی\s*سے\s*آرام/gi,
    "relieved by drinking warm water",
  ],
  [
    /\broshni\s+se\s+(?:takleef|dard|masla)?\s*b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))\s*(?:hai)?\b|روشنی\s*سے\s*تکلیف\s*بڑھتی\s*ہے/gi,
    "aggravated by exposure to light",
  ],
  [
    /\bandhere\s+kamre\s+(?:mein|me|main)\s+aa?raa?m\s+(?:milta|milti|aata|ata)\s*(?:hai)?\b|اندھیرے\s*کمرے\s*میں\s*آرام\s*ملتا\s*ہے/gi,
    "relieved by resting in a dark room",
  ],
  [
    /\bdhoop\s+se\s+(?:takleef|dard|masla)?\s*b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))\s*(?:hai)?\b|دھوپ\s*سے\s*(?:تکلیف\s*)?بڑھ(?:\s*جاتی\s*ہے)?/gi,
    "worse from sunlight",
  ],
  [
    /\bsubah\s+(?:ko\s+|ke\s+waqt\s+)?(?:zyada\s+(?:hota|hoti)\s*(?:hai)?|(?:takleef|dard|masla)?\s*b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))\s*(?:hai)?)\b|صبح\s*(?:زیادہ|بڑھ)/gi,
    "worse in the morning",
  ],
  [
    /\braat\s+ko\s+dard\s+b[ae](?:rh|dh)(?:ta|ti)\s*(?:hai)?\b/gi,
    "pain worse at night",
  ],
  [
    /\braat\s+ko\s+(?:zyada\s+(?:hota|hoti)\s*(?:hai)?|(?:takleef|dard|masla)?\s*b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))\s*(?:hai)?)\b|رات\s*کو\s*(?:زیادہ|تکلیف\s*بڑھ)/gi,
    "worse at night",
  ],
  [
    /\bchalne\s+(?:phirne\s+)?se\s+(?:masla|takleef|dard)?\s*(?:b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))|zyada)\s*(?:hai)?\b|چلنے\s*پھرنے\s*سے/gi,
    "worse from motion / walking",
  ],
  [
    /\b(?:aa?raa?m\s+(?:milta|milti|aata|ata)\s+hai\s+rest\s+se|rest\s+se\s+aa?raa?m\s+(?:milta|milti|aata|ata)\s*(?:hai)?|aa?raa?m\s+karne\s+se\s+aa?raa?m\s+(?:milta|aata)\s*(?:hai)?)\b|آرام\s*کرنے\s*سے\s*آرام/gi,
    "relieved by rest",
  ],
  [
    /\bdabane\s+se\s+(?:aa?raa?m|behtar)\s+(?:milta|hota)?\s*(?:hai)?\b|دبانے\s*سے\s*آرام/gi,
    "relieved by pressure",
  ],

  // Core symptoms & generals
  [/\bthe\s+patient\s+headache(?:\s+(?:hota|ho\s+raha))?(?:\s+hai)?\b/gi, "The patient has a headache"],
  [/\b(?:sa?r|sir)(?:\s+(?:mein|me|main))?\s+dard(?:\s+hota)?(?:\s+hai)?\b|سر\s*(?:میں)?\s*درد/gi, "headache"],
  [/\bflu\b|فلو/gi, "flu"],
  [/\bbukhar(?:\s+(?:hota|hai))?\b|بخار/gi, "fever"],
  [/\bkhushk\s+khansi(?:\s+hai)?\b|خشک\s*کھانسی/gi, "dry cough"],
  [/\bbalgham\s+(?:wali|ke\s+sath)?\s*khansi(?:\s+hai)?\b|بلغم\s*والی\s*کھانسی/gi, "productive cough"],
  [/\bkhansi(?:\s+(?:hota|hoti|hai))?\b|کھانسی/gi, "cough"],
  [/\b(?:matli|jee\s+matlana)(?:\s+(?:hota|hoti|hai))?\b|متلی/gi, "nausea"],
  [/\b(?:ulti|qay)(?:\s+(?:hoti|aati|hai))?\b|الٹی|قے/gi, "vomiting"],
  [/\bp(?:ai|e)t(?:\s+(?:mein|me|main))?\s+dard(?:\s+hota)?(?:\s+hai)?\b|پیٹ\s*(?:میں)?\s*درد/gi, "abdominal pain"],
  [/\bkamar(?:\s+(?:mein|me|main))?\s+dard(?:\s+hota)?(?:\s+hai)?\b|کمر\s*درد/gi, "back pain"],
  [/\bjoron\s+(?:ka|mein)\s+dard(?:\s+hota)?(?:\s+hai)?\b|جوڑوں\s*کا\s*درد/gi, "joint pain"],
  [/\bseene(?:\s+(?:mein|me|main))?\s+dard(?:\s+hota)?(?:\s+hai)?\b|سینے\s*میں\s*درد/gi, "chest pain"],
  [/\bsaans\s+(?:phoolna|lene\s+mein\s+takleef)\b|سانس\s*پھولنا/gi, "shortness of breath"],
  [/\b(?:zuka?am|naak\s+behna)\b|زکام|ناک\s*بہنا/gi, "runny nose"],
  [/\bnaak\s+band\b|ناک\s*بند/gi, "nasal congestion"],
  [/\bchakkar(?:\s+(?:aate\s+hain|aata\s+hai|hai))?\b|چکر(?:\s*آنا)?/gi, "dizziness"],
  [/\bqabz(?:\s+hai)?\b|قبض/gi, "constipation"],
  [/\bdast(?:\s+(?:hain|hai))?\b|اسہال|دست/gi, "diarrhea"],
  [/\b(?:tezabiyat|seene\s+mein\s+jalan)\b|تیزابیت/gi, "acidity"],
  [/\b(?:thakan|thakawat)(?:\s+(?:mehsoos\s+hoti\s+hai|hai))?\b|\bkamzori(?:\s+hai)?\b|کمزوری|تھکاوٹ/gi, "fatigue and weakness"],
  [/\bpyas\s+(?:zyada|bohat)(?:\s+lagti\s+hai)?\b|زیادہ\s*پیاس|پیاس\s*(?:زیادہ|بہت)(?:\s*لگتی\s*ہے)?/gi, "increased thirst"],
  [/\bpyas\s+kam(?:\s+lagti\s+hai)?\b|پیاس\s*کم(?:\s*لگتی\s*ہے)?/gi, "decreased thirst"],
  [/\bghabrahat(?:\s+(?:hoti\s+hai|hai))?\b|گھبراہٹ/gi, "anxiety"],
  [/\bbe\s*chaini(?:\s+(?:hoti\s+hai|hai))?\b|بے\s*چینی/gi, "restlessness"],
  [/\b(?:chirchirapan|chidchidapan)(?:\s+hai)?\b|چڑچڑاپن/gi, "irritability"],

  // Connectors & residual Urdu pronouns
  [/(?:اس|ان)\s*(?:کو|ہیں)|اسے|انہیں/g, "the patient"],
  [/(?:اس|ان)\s*(?:کا|کی|کے)/g, "the patient's"],
  [/\bke\s+sa?ath\b|کے\s*ساتھ/gi, "accompanied by"],
  [/\baur\b|اور/gi, "and"],
  [/\b(?:lekin|magar)\b|لیکن|مگر/gi, "but"],
  [/\bbhi\s+hai\b|بھی\s*ہے/gi, ""],
];

const INDEPENDENT_CLAUSE_SPLIT_REGEX =
  /(?:,\s*(?:and|but)\s+|\s+(?:and|but)\s+(?=(?:drinking|eating|consuming|exposure|relieved|worse|worsens|better|the\s+patient|he|she|they|symptoms|pain|fever|cough|headache|nausea|vomiting|there\s+is)\b))/i;

function formatTranslatedClinicalBullets(text: string): string {
  const sentences = text
    .split(/(?:\n+|(?<=[.!?])\s+|;\s*)/)
    .map((s) => s.trim())
    .filter(Boolean);

  const bullets: string[] = [];
  for (const sentence of sentences) {
    const subClauses = sentence
      .split(INDEPENDENT_CLAUSE_SPLIT_REGEX)
      .map((c) => c.trim())
      .filter(Boolean);

    for (const sub of subClauses) {
      let cleaned = sub
        .replace(/^[-•*\s]+/, "")
        .replace(/^(?:in\s+addition|and|but|also)\s*,?\s+/i, "")
        .replace(/\s+([.,!?;:])/g, "$1")
        .replace(/\.{2,}/g, ".")
        .replace(/\s{2,}/g, " ")
        .trim();

      if (!cleaned || PURE_CONNECTOR_CLAUSE_REGEX.test(cleaned)) continue;

      // Capitalize first letter
      cleaned = cleaned.replace(/^([a-z])/, (_, ch: string) => ch.toUpperCase());

      if (!/[.!?]$/.test(cleaned)) {
        cleaned = `${cleaned}.`;
      }

      bullets.push(`- ${cleaned}`);
    }
  }

  return bullets.join("\n");
}

/**
 * Translate Roman Urdu, Urdu script, or mixed clinical narration into clean,
 * fluent bullet-point Clinical English BEFORE clause extraction, stripping
 * non-clinical meta-intent & conversational filler while preserving negations and uncertainty.
 */
export function translateClinicalNarrativeToEnglish(rawText: string): string {
  let text = rawText.replace(/\r\n/g, "\n").trim();
  if (!text) return "";

  // 1. Strip non-clinical meta-intent & conversational filler phrases
  for (const pattern of META_INTENT_STRIP_PATTERNS) {
    text = text.replace(pattern, " ");
  }

  // 2. Apply longest-match-first clinical phrase translations
  for (const [pattern, replacement] of NARRATIVE_TRANSLATION_RULES) {
    text = text.replace(pattern, replacement);
  }

  // 3. Polish grammar for relative modality clauses & remove any leftover Urdu/Roman-Urdu fragments
  text = text
    .replace(/\u06D4/g, ". ")
    .replace(/\u060C/g, ", ")
    .replace(/[\u0600-\u06FF]+/g, " ")
    .replace(
      /\bthe\s+patient\s+(during\s+[^.,;!?]+?)\s+(develops?|has|experiences?|gets?)\s+([^.,;!?]+)/gi,
      "The patient $2 $3 $1"
    )
    .replace(/\bthe\s+patient\s+during\s+cold\s+weather\b/gi, "During cold weather, the patient")
    .replace(/\bthe\s+patient\s+(?=the\s+patient\b)/gi, "")
    .replace(/\bthe\s+patient\s+(?=throat\s+discomfort\s+starts)/gi, "")
    .replace(/\band\s*\.\s*In\s+addition,/gi, ". In addition,")
    .replace(/consuming\s+sour\s+foods\s+aggravates\s+causes\s+a\s+sore\s+throat/gi, "consuming sour foods causes a sore throat")
    .replace(/,\s*worse in the morning/gi, ", which is worse in the morning")
    .replace(/\band\s+(drinking warm water provides relief|relieved by)/gi, ", and $1")
    .replace(/\b(?:hai|hain|hota|hoti|hote|ho\s+jata|ho\s+jati|jiska|jisko|jinke)\b/gi, " ")
    .replace(/,\s*,+/g, ",")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\.{2,}/g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();

  return formatTranslatedClinicalBullets(text);
}

function splitClauses(raw: string): string[] {
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/^[-•*]\s+/gm, "");
  const roughParts = normalized.split(
    /(?:\n+|(?<=[.!?۔])\s+|;\s*|[,\u060C]\s*|\s+\b(?:aur|jiska|jisko|jinke|lekin|magar|jabke|jabki|agar|jab|to\s+uske|which\s+is|and|also|plus|causes)\b\s+|\s+(?:اور|لیکن|مگر|جبکہ)\s+|\s+(?=(?:after\s+exposure\s+to|during\s+cold\s+weather|throat\s+discomfort|consuming\s+sour|worse(?=\s+(?:from|in|at|by|after|with|during|on)\b)|worsens?(?=\s+(?:from|in|at|by|after|with|during|on)\b)|better|aggravated|relieved|accompanied|associated|history\s+of|allerg|taking|diagnosed|ke\s+sa?ath|sa?ath\s+mein)\b)|(?=\s*کے\s*ساتھ))/i
  );

  const result: string[] = [];
  for (const part of roughParts) {
    const cleaned = stripFillerIntro(part);
    if (cleaned.length >= 3 && !PURE_CONNECTOR_CLAUSE_REGEX.test(cleaned)) {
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
    pattern: /\b(gala\s*kharab|kharab\s*gala|sore\s*throat|develops?\s+a\s+sore\s+throat)\b|گلا\s*خراب/i,
    englishText: "Sore throat",
    urduText: "گلا خراب",
    categoryHint: "chiefComplaints",
    anatomicalLocation: "Throat",
    sensation: "Soreness",
  },
  {
    pattern:
      /\b(gale\s*(?:mein|me|main)\s*kharash|irritation\s+in\s+(?:the\s+)?throat|throat\s+irritation)\b|گلے\s*میں\s*(?:خراش|خارش)/i,
    englishText: "Irritation in the throat",
    urduText: "گلے میں خراش",
    categoryHint: "clinicalSymptoms",
    anatomicalLocation: "Throat",
    sensation: "Irritation / scratching",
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
  // Cold / warm / light / dark modalities
  {
    pattern:
      /\b(thandi\s+hawa(?:\s+(?:pade|pare|lagne|se|chalne))?|after\s+exposure\s+to\s+cold\s+air|exposure\s+to\s+cold\s+air|worse\s+(?:from|after|by)\s+(?:exposure\s+to\s+)?cold\s+air)\b|ٹھنڈی\s*ہوا/i,
    englishText: "Exposure to cold air",
    urduText: "ٹھنڈی ہوا لگنے سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold air",
  },
  {
    pattern:
      /\b(thandi\s+chee?z(?:en|ein|on)?\s+khane\s+se\s+(?:masla|takleef|dard|halat)?\s*(?:barh|zyada)|worse\s+(?:from|after)\s+(?:eating\s+|consuming\s+)cold\s+(?:food|things|drinks)|worse\s+(?:from|after)\s+cold\s+(?:food|things))\b|ٹھنڈی\s*چیزیں\s*کھانے\s*سے/i,
    englishText: "Worse from consuming cold food or drinks",
    urduText: "ٹھنڈی چیزوں سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold food or drinks",
  },
  {
    pattern:
      /\b(aggravated\s+by\s+drinking\s+cold\s+water|worse\s+(?:from|after)\s+drinking\s+cold\s+water)\b/i,
    englishText: "Drinking cold water",
    urduText: "ٹھنڈا پانی پینے سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold water",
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
      /\b(garam\s+pani\s+(?:peene|pine)?\s*se\s*(?:kuch\s+)?aa?raa?m\s+(?:milta|milti|aata|ata)|drinking\s+warm\s+water\s+provides\s+(?:some\s+)?relief|better\s+from\s+warm\s+(?:water|drinks))\b|گرم\s*پانی\s*سے\s*آرام/i,
    englishText: "Drinking warm water",
    urduText: "گرم پانی سے آرام",
    categoryHint: "relievingFactors",
    modality: "Warm drinks",
  },
  {
    pattern:
      /\b(roshni\s+se\s+takleef\s+b[ae](?:rh|dh)(?:ta|ti)?|aggravated\s+by\s+exposure\s+to\s+light|worse\s+(?:from|in|by)\s+(?:exposure\s+to\s+)?light)\b|روشنی\s*سے\s*تکلیف/i,
    englishText: "Exposure to light",
    urduText: "روشنی سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Light",
  },
  {
    pattern:
      /\b(andhere\s+kamre\s+mein\s+aa?raa?m|relieved\s+by\s+resting\s+in\s+a\s+dark\s+room|resting\s+in\s+a\s+dark\s+room)\b|اندھیرے\s*کمرے\s*میں\s*آرام/i,
    englishText: "Resting in a dark room",
    urduText: "اندھیرے کمرے میں آرام",
    categoryHint: "relievingFactors",
    modality: "Dark room",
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
      /\b(during\s+cold\s+weather|cold\s+weather|thand[aei]\s+mausam(?:\s+mein)?)\b|سرد\s*موسم/i,
    englishText: "Cold weather",
    urduText: "سرد موسم سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Cold weather",
  },
  {
    pattern:
      /\b(consuming\s+sour\s+foods?|sour\s+foods?|khatt[aei]\s+chee?z(?:en|ein|an|on)?)\b|کھٹی\s*چیزیں/i,
    englishText: "Sour food",
    urduText: "کھٹی چیزوں سے زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Sour food",
  },
  {
    pattern:
      /\b(worse\s+in\s+the\s+evening|evening\s+aggravation|shaam\s+(?:ko|nu)\s+(?:zyada|barh|wadh))\b|شام\s*کو\s*(?:زیادہ|بڑھ)/i,
    englishText: "Evening aggravation",
    urduText: "شام کو زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Evening",
  },
  {
    pattern:
      /\b(pain\s+decreases\s+in\s+the\s+morning|morning\s+improvement|better\s+in\s+the\s+morning|subah\s+(?:ko\s+|nu\s+)?(?:dard|takleef)?\s*kam\s+(?:hota|hoti|hunda))\b|صبح\s*(?:درد\s*)?کم\s*ہوتا/i,
    englishText: "Morning improvement",
    urduText: "صبح کے وقت بہتری",
    categoryHint: "relievingFactors",
    modality: "Morning",
  },
  {
    pattern: /\b(before\s+(?:meals|eating|food)|khane\s+se\s+pehle)\b|کھانے\s*سے\s*پہلے/i,
    englishText: "Before eating",
    urduText: "کھانے سے پہلے",
    categoryHint: "aggravatingFactors",
    modality: "Before meals",
  },
  {
    pattern: /\b(during\s+menstruation|mahwari\s+(?:ke\s+dauran|mein))\b|ماہواری\s*کے\s*دوران/i,
    englishText: "During menstruation",
    urduText: "ماہواری کے دوران",
    categoryHint: "aggravatingFactors",
    modality: "During menstruation",
  },
  {
    pattern:
      /\b(raat\s+ko\s+(?:masla|takleef|dard)?\s*(?:barh|zyada)|worsens?\s+at\s+night|worse\s+at\s+night)\b|رات\s*کو\s*(?:تکلیف|درد)?\s*بڑھ/i,
    englishText: "Worse at night",
    urduText: "رات کو زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Night",
  },
  {
    pattern:
      /\b(subah\s+(?:ko\s+)?(?:masla|takleef|dard)?\s*(?:barh|zyada)|worse\s+in\s+the\s+morning)\b|صبح\s*(?:تکلیف|درد)?\s*بڑھ/i,
    englishText: "Morning",
    urduText: "صبح کے وقت زیادتی",
    categoryHint: "aggravatingFactors",
    modality: "Morning",
  },
  // Core common symptoms
  {
    pattern: /\b(flu|influenza)\b|فلو/i,
    englishText: "Flu",
    urduText: "فلو",
    categoryHint: "chiefComplaints",
  },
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

function containsWholePhrase(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (haystack === needle) return true;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(haystack);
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
      if (containsWholePhrase(cNorm, term) || containsWholePhrase(term, cNorm)) {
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

const MODALITY_SYNONYMS: Array<{ pattern: RegExp; targets: string[] }> = [
  { pattern: /\b(cold\s+water|cold\s+drinks?|thanda\s+pani)\b/i, targets: ["Cold drinks"] },
  { pattern: /\b(warm\s+water|warm\s+drinks?|garam\s+pani)\b/i, targets: ["Warm drinks", "Warm water"] },
  { pattern: /\b(sour\s+foods?|khatt[aei]\s+chee?z(?:en|ein|an|on)?)\b/i, targets: ["Sour food", "Sour foods", "Acid food"] },
  { pattern: /\b(cold\s+air|exposure\s+to\s+cold\s+air|thandi\s+hawa)\b/i, targets: ["Cold air"] },
  { pattern: /\b(cold\s+weather|sard\s+mausam)\b/i, targets: ["Cold weather"] },
  { pattern: /\b(dark\s+room|darkness|andhere\s+kamre)\b/i, targets: ["Darkness"] },
  { pattern: /\b(after\s+eating|after\s+meals?|khane\s+ke\s+baad)\b/i, targets: ["After meals", "After eating"] },
  { pattern: /\b(before\s+eating|before\s+meals?|khane\s+se\s+pehle)\b/i, targets: ["Before meals"] },
  { pattern: /\b(morning|subah)\b/i, targets: ["Morning"] },
  { pattern: /\b(evening|shaam)\b/i, targets: ["Evening"] },
  { pattern: /\b(night|raat)\b/i, targets: ["Night"] },
  { pattern: /\b(motion|movement|chalne)\b/i, targets: ["Motion", "Gentle movement"] },
  { pattern: /\b(walking|chalne\s+phirne)\b/i, targets: ["Walking", "Continuous walking"] },
  { pattern: /\b(rest|aaram)\b/i, targets: ["Rest"] },
  { pattern: /\b(pressure|dabane)\b/i, targets: ["Pressure", "Firm pressure"] },
  { pattern: /\b(light|sunlight|roshni|dhoop)\b/i, targets: ["Light"] },
  { pattern: /\b(during\s+menstruation|mahwari)\b/i, targets: ["During menstruation"] },
];

function matchModalityFactor(
  clause: string,
  factors: Array<{ id: string; name: string; category?: string | null; urduName?: string | null }>
): { id: string; name: string; category?: string | null; urduName?: string | null } | null {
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

  for (const syn of MODALITY_SYNONYMS) {
    if (syn.pattern.test(clause)) {
      for (const target of syn.targets) {
        const tNorm = norm(target);
        const found = factors.find((f) => norm(f.name) === tNorm);
        if (found) return found;
      }
    }
  }
  return null;
}

const AGGRAVATION_REGEX =
  /\b(worse\s+(?:from|in|at|by|after|with|during|on)|after\s+exposure\s+to|aggravat(?:ed|es|ion)\s+(?:by|from|in|at)|worsens?\s+(?:with|in|at|from|at)|(?:se\s+b[ae]rh\s+(?:jata|jati|te|ti)|b[ae](?:rh|dh)(?:ta|ti|\s+(?:jata|jati))|se\s+zyada\s+(?:hota|hoti)|takleef\s+b[ae](?:rh|dh)(?:ta|ti)?))\b|بڑھ\s*(?:جاتی|جاتا|تی|تا)|زیادہ\s*ہوتا|تکلیف\s*بڑھ/i;

const RELIEVING_REGEX =
  /\b(better\s+(?:from|in|at|by|after|with|during|on)|reliev(?:ed|es)\s+(?:by|from|with|after|in)|provides\s+(?:some\s+)?relief|ameliorat(?:ed|ion)|improves?\s+(?:with|after|in)|decreases?\s+(?:in|with|after)|(?:aa?raa?m\s+(?:aata|ata|milta|milti)|behtar\s+(?:hota|hoti)|kam\s+(?:hota|hoti)\s+hai|se\s+aa?raa?m))\b|آرام\s*(?:آتا|ملتا)|بہتر\s*(?:ہوتا|ہوتی)|کم\s*ہوتا/i;

const CONCOMITANT_REGEX =
  /\b(accompanied\s+by|associated\s+with|along\s+with|concomitant|ke\s+sa?ath|sa?ath\s+mein)\b|کے\s*ساتھ/i;

const MENTAL_EMOTIONAL_REGEX =
  /\b(anxiet(?:y|ies)|anxious|irritab(?:le|ility)|angry|anger|fear(?:ful)?|fright|sad(?:ness)?|depress(?:ed|ion)|weep(?:ing|s)|cry(?:ing)?|restless(?:ness)?|emotional|sensitive|grief|mood\s*swings|worry|ghabrahat|be\s*chaini|bechaini|chirchirapan|chidchidapan|khauf|uda?asi|gh?ussa|pareshani|tension)\b|گھبراہٹ|چڑچڑاپن|خوف|اداسی|بے\s*چینی|رونا|غصہ/i;

const GENERAL_SYMPTOM_REGEX =
  /\b(thirst(?:y|less(?:ness)?)?|appetite|craving|desire\s+for|aversion\s+to|sleep|insomnia|sleepless|perspir(?:ation|ing)|sweat(?:ing|s)?|thermal|chilly|cold\s+sensitive|heat\s+sensitive|fatigue|weakness|exhaustion|energy\s+level|pyas|piyas|bhook|bhuk|neend|nind|thakan|thakawat|kamzori|paseena|pasina|(?:sardi|garmi)\s+lag(?:ti|ta))\b|پیاس|بھوک|نیند|پسینہ|سردی|گرمی|کمزوری|تھکاوٹ/i;

const HISTORY_CONTEXT_REGEX =
  /\b(history\s+of|past\s+history|previous(?:ly)?|diagnosed\s+with|known\s+case|k\/c\/o|taking\s+|current\s+medicin|allergic\s+to|allerg(?:y|ies)|lab|hba1c|cbc|tsh|ultrasound|x-ray|mri|ct\s+scan|biopsy|report|bp\s*[:=]?\s*\d|blood\s+pressure|diabetes|hypertension|thyroid|surgery|operated|purani\s+bimari|pehle\s+se|sugar\s+(?:hai|ki|ka|marz|patient)|dawai\s+(?:le|kha))\b|پرانی\s*بیماری|پہلے\s*سے|شوگر|بلڈ\s*پریشر|دوائی|الرجی|ٹیسٹ|رپورٹ/i;

const COMPLAINT_HINT_REGEX =
  /\b(headache|migraine|fever|cough|cold|flu|vomiting|nausea|diarrhea|constipation|acidity|gastritis|hair\s*fall|alopecia|pcos|joint\s*pain|arthritis|back\s*pain|sciatica|asthma|allergy|eczema|psoriasis|acne|insomnia|vertigo|dizziness|palpitation|pain|burning|itching|bleeding|discharge|swelling|sore\s*throat|sa?r\s*dard|bukhar|khansi|zuka?am|ulti|qabz|kamar\s*dard|joron\s*ka\s*dard|chakkar|jalan|kharish|sujan|gala\s*kharab|baal\s*girna|p(?:ai|e)t\s*dard|dast)\b|سر\s*درد|بخار|کھانسی|الٹی|قے|قبض|بال\s*گرنا|جوڑوں\s*کا\s*درد|کمر\s*درد|چکر/i;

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

const REPERTORY_STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "after", "before", "during", "while",
  "patient", "develops", "experiences", "also", "mild", "severe", "worse",
  "better", "aggravated", "relieved", "exposure", "pain", "symptom", "problem",
  "feeling", "complaint", "having", "feels", "some", "drinking", "eating",
  "due", "into", "entering", "upon", "when", "then",
]);

// Single generic modifiers/words that MUST NEVER trigger a match on their own
const NON_SUFFICIENT_SINGLE_TOKEN = new Set([
  "sore", "cold", "warm", "hot", "heat", "hard", "dry", "wet", "room",
  "air", "wind", "water", "drinks", "food", "foods", "sour", "weather", "damp", "common",
  "continued", "sudden", "high", "low", "chronic", "acute", "general",
  "swollen", "burning", "sensation", "affection", "irritation",
]);

const ANATOMICAL_GROUPS: Array<{
  key: string;
  terms: RegExp;
}> = [
  { key: "throat", terms: /\b(throat|pharynx|tonsil|tonsils|swallow|swallowing|gala|gale|larynx)\b/i },
  { key: "breast_postpartum", terms: /\b(breast|mammary|lactation|post\s*partum|mastitis|nipple)\b/i },
  { key: "extremities_joints", terms: /\b(extremities|joint|joints|knee|knees|ankle|wrist|elbow|shoulder|hip|finger|toe|limb|limbs|rheumat)\b/i },
  { key: "nose", terms: /\b(nose|nasal|coryza|nostril|sinus|sneez|common\s+cold)\b/i },
  { key: "respiratory", terms: /\b(respiratory|cough|bronch|asthma|lung|lungs|wheez|sputum|expectoration|dyspnea)\b/i },
  { key: "head", terms: /\b(head|headache|temple|temples|forehead|occiput|vertex|migraine)\b/i },
  { key: "abdomen_stomach", terms: /\b(stomach|abdomen|abdominal|gastric|epigastri|bowel|colon|diarrhea|constipation)\b/i },
  { key: "eye", terms: /\b(eye|eyes|vision|ocular|eyelid|conjunctiv)\b/i },
  { key: "ear", terms: /\b(ear|ears|otitis|hearing|tinnitus)\b/i },
  { key: "skin", terms: /\b(skin|rash|eruption|eczema|urticaria|itching|pruritus)\b/i },
  { key: "urinary", terms: /\b(urinary|urine|bladder|kidney|urethra|micturition)\b/i },
  { key: "female", terms: /\b(uterus|ovary|menses|menstrual|vaginal|leucorrhea)\b/i },
];

function detectAnatomicalGroups(text: string): Set<string> {
  const groups = new Set<string>();
  for (const g of ANATOMICAL_GROUPS) {
    if (g.terms.test(text)) {
      groups.add(g.key);
    }
  }
  return groups;
}

const AGG_DIRECTION_REGEX = /\b(agg|aggravat|worse|worsens?|due\s+to|on\s+entering)\b/i;
const REL_DIRECTION_REGEX = /\b(amel|ameliorat|better|relieved|relief)\b/i;

function tokenizeClinicalAnchors(s: string): string[] {
  return tokenize(s).filter((w) => !REPERTORY_STOP_WORDS.has(w));
}

export function matchRepertoryRubricsForItem(
  item: Pick<
    ExtractedClinicalItem,
    "text" | "normalizedText" | "matchedName" | "anatomicalLocation" | "modality" | "linkedToSymptom"
  >,
  library: Pick<ClinicalLibrarySnapshot, "repertoryRubrics" | "knowledgeEntries">,
  category?: IntakeCategoryKey
): {
  matches: RepertoryMatchCandidate[];
  status: RepertoryMatchClassification;
} {
  const rubrics = library.repertoryRubrics || [];
  const entries = library.knowledgeEntries || [];
  if (rubrics.length === 0 && entries.length === 0) {
    return { matches: [], status: "NO_MATCH" };
  }

  const queryPhrases = [item.matchedName, item.normalizedText, item.text, item.modality]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => norm(v));
  const queryAnchors = Array.from(
    new Set(queryPhrases.flatMap((p) => tokenizeClinicalAnchors(p)))
  );
  if (queryAnchors.length === 0) {
    return { matches: [], status: "NO_MATCH" };
  }

  const itemContextText = [
    item.anatomicalLocation,
    item.linkedToSymptom,
    item.text,
    item.normalizedText,
  ]
    .filter(Boolean)
    .join(" ");
  const itemGroups = detectAnatomicalGroups(itemContextText);
  const isAggModality = category === "aggravatingFactors";
  const isRelModality = category === "relievingFactors";

  const evaluateCandidate = (
    targetChapter: string,
    targetTitle: string,
    targetExtra = ""
  ): { classification: Exclude<RepertoryMatchClassification, "NO_MATCH">; score: number } | null => {
    const chapterNorm = norm(targetChapter);
    const titleNorm = norm(targetTitle);
    const fullNorm = norm(`${targetChapter} ${targetTitle}`);
    if (!titleNorm) return null;

    // 1. Strict anatomical compatibility guard:
    // If the item has a known anatomical focus (e.g. "throat"), reject rubrics belonging
    // to a different specific organ/chapter (e.g. breast/postpartum, extremities/joints, nose, respiratory).
    const targetGroups = detectAnatomicalGroups(`${targetChapter} ${targetTitle}`);
    const isGeneralChapter = /\b(generalities|general|modalities|fever)\b/i.test(chapterNorm);
    if (itemGroups.size > 0 && targetGroups.size > 0) {
      const sharesGroup = Array.from(targetGroups).some((g) => itemGroups.has(g));
      if (!sharesGroup && !isGeneralChapter) {
        return null;
      }
      // Even in Generalities/Fever, reject if targetTitle explicitly names a conflicting organ
      if (!sharesGroup && isGeneralChapter) {
        const targetTitleGroups = detectAnatomicalGroups(targetTitle);
        if (targetTitleGroups.size > 0) {
          return null;
        }
      }
    }

    // 2. Modality direction guard: never match a relief to an aggravation rubric or vice versa
    const targetDirectionText = `${targetTitle} ${targetExtra}`;
    if (isAggModality && REL_DIRECTION_REGEX.test(targetDirectionText) && !AGG_DIRECTION_REGEX.test(targetDirectionText)) {
      return null;
    }
    if (isRelModality && AGG_DIRECTION_REGEX.test(targetDirectionText) && !REL_DIRECTION_REGEX.test(targetDirectionText)) {
      return null;
    }
    // Never match "Common cold" (nasal coryza) to cold air/water modalities
    if ((isAggModality || isRelModality) && /\bcommon\s+cold\b/i.test(targetTitle)) {
      return null;
    }

    // 3. Exact phrase match
    if (queryPhrases.some((q) => titleNorm === q || fullNorm === q)) {
      return { classification: "EXACT", score: 1.0 };
    }

    // 4. Semantic anchor overlap with non-sufficient-single-token guard
    const targetTokens = new Set(tokenizeClinicalAnchors(fullNorm));
    const hits = queryAnchors.filter((a) => targetTokens.has(a));
    if (hits.length === 0) return null;

    const coverage = hits.length / queryAnchors.length;
    const hasSpecificHit = hits.some((h) => !NON_SUFFICIENT_SINGLE_TOKEN.has(h));
    const sharesAnatomicalChapter =
      itemGroups.size > 0 && Array.from(targetGroups).some((g) => itemGroups.has(g));

    // For modalities (cold air, cold water, warm water), require >= 2 modality tokens OR exact modality in compatible chapter
    if (isAggModality || isRelModality) {
      if (hits.length >= 2 && coverage >= 0.65 && (sharesAnatomicalChapter || isGeneralChapter)) {
        return { classification: "STRONG_SEMANTIC", score: 0.78 + coverage * 0.15 };
      }
      if (hits.length >= 2 && (sharesAnatomicalChapter || isGeneralChapter)) {
        return { classification: "POSSIBLE", score: 0.48 + coverage * 0.15 };
      }
      return null;
    }

    if (hits.length >= 2 && coverage >= 0.65) {
      const bonus = sharesAnatomicalChapter ? 0.08 : 0;
      return { classification: "STRONG_SEMANTIC", score: 0.75 + coverage * 0.17 + bonus };
    }

    // Single-token match is ONLY allowed if the matched token is a high-specificity clinical term
    // (NOT a generic modifier like "sore", "cold", "warm") AND chapter is compatible
    if (
      hits.length === 1 &&
      hasSpecificHit &&
      (sharesAnatomicalChapter || (targetGroups.size === 0 && coverage >= 0.5))
    ) {
      return {
        classification: "POSSIBLE",
        score: 0.42 + (sharesAnatomicalChapter ? 0.15 : 0) + coverage * 0.15,
      };
    }

    return null;
  };

  const scored: Array<{ score: number; candidate: RepertoryMatchCandidate }> = [];

  for (const r of rubrics) {
    const res = evaluateCandidate(r.section, r.rubric);
    if (!res) continue;

    const meds = r.relatedMedicines
      ? r.relatedMedicines
          .split(/[,;|]+/)
          .map((m) => m.trim())
          .filter(Boolean)
          .slice(0, 8)
      : undefined;
    scored.push({
      score: res.score,
      candidate: {
        rubricId: r.id,
        rubricTitle: r.rubric,
        chapter: r.section,
        classification: res.classification,
        sourceBook: r.source || "HomeoRX Repertory",
        pageNumber: null,
        supportingEvidence: `${r.section}: ${r.rubric}`,
        relatedMedicines: meds,
        confidence:
          res.classification === "EXACT"
            ? "HIGH"
            : res.classification === "STRONG_SEMANTIC"
              ? "MEDIUM"
              : "LOW",
        sourceKind: "REPERTORY_RUBRIC",
      },
    });
  }

  for (const e of entries) {
    const res = evaluateCandidate(e.categoryName, e.symptom || e.title, e.originalText);
    if (!res) continue;

    scored.push({
      score: res.score - 0.02,
      candidate: {
        rubricId: e.id,
        rubricTitle: e.symptom || e.title,
        chapter: e.categoryName,
        classification: res.classification,
        sourceBook: e.sourceTitle || "Knowledge Library",
        pageNumber: e.sourcePage || null,
        supportingEvidence: e.originalText.slice(0, 180),
        relatedMedicines: e.remedies?.slice(0, 8),
        confidence:
          res.classification === "EXACT"
            ? "HIGH"
            : res.classification === "STRONG_SEMANTIC"
              ? "MEDIUM"
              : "LOW",
        sourceKind: "KNOWLEDGE_ENTRY",
      },
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const seenTitles = new Set<string>();
  const matches: RepertoryMatchCandidate[] = [];
  for (const s of scored) {
    const key = norm(`${s.candidate.chapter}|${s.candidate.rubricTitle}`);
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    matches.push(s.candidate);
    if (matches.length >= 5) break;
  }

  const bestStatus: RepertoryMatchClassification =
    matches.length > 0 ? matches[0].classification : "NO_MATCH";
  return { matches, status: bestStatus };
}

function attachRepertoryMatchesAndModalityLinks(
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>,
  library: ClinicalLibrarySnapshot
): void {
  const primaryAnchor =
    categories.chiefComplaints[0]?.matchedName ||
    categories.chiefComplaints[0]?.text ||
    categories.clinicalSymptoms[0]?.matchedName ||
    categories.clinicalSymptoms[0]?.text ||
    null;

  const matchCategories: IntakeCategoryKey[] = [
    "chiefComplaints",
    "clinicalSymptoms",
    "aggravatingFactors",
    "relievingFactors",
    "concomitantSymptoms",
    "mentalEmotionalSymptoms",
    "generalSymptoms",
  ];

  for (const cat of matchCategories) {
    for (const item of categories[cat]) {
      const isNegated = item.polarity === "ABSENT" || item.polarity === "DENIED";
      if (!item.status) {
        item.status = isNegated
          ? "REJECTED"
          : item.polarity === "UNCERTAIN"
            ? "UNCERTAIN"
            : "PROPOSED";
      }
      // Only fall back to primaryAnchor when linkedToSymptom was not explicitly
      // resolved per-sentence/per-bullet (e.g., undefined from LLM path).
      // Explicit null means a modality appeared before any complaint/symptom.
      if (
        (cat === "aggravatingFactors" || cat === "relievingFactors") &&
        item.linkedToSymptom === undefined &&
        primaryAnchor
      ) {
        item.linkedToSymptom = primaryAnchor;
      }
      if (!isNegated) {
        const { matches, status } = matchRepertoryRubricsForItem(item, library, cat);
        item.repertoryMatches = matches;
        item.repertoryMatchStatus = status;
        item.acceptedRubricId =
          matches.length > 0 &&
          (status === "EXACT" || status === "STRONG_SEMANTIC")
            ? matches[0].rubricId
            : null;
      } else {
        item.repertoryMatches = [];
        item.repertoryMatchStatus = "NO_MATCH";
        item.acceptedRubricId = null;
      }
    }
  }

  for (const hist of categories.medicalHistory) {
    if (!hist.status) hist.status = "PROPOSED";
    hist.repertoryMatches = [];
    hist.repertoryMatchStatus = "NO_MATCH";
    hist.acceptedRubricId = null;
  }
}


const UNCLASSIFIED_CHECK_STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "after", "before", "during", "while",
  "patient", "reports", "develops", "experiences", "has", "have", "having",
  "causes", "provides", "relief", "worsens", "worse", "better", "aggravated",
  "relieved", "consuming", "drinking", "eating", "exposure", "some", "also",
  "that", "this", "their", "them", "they", "into", "upon", "when", "then",
]);

function detectUnclassifiedClinicalStatements(
  normalizedEnglish: string,
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>
): string[] {
  if (!normalizedEnglish.trim()) return [];

  const allItems = Object.values(categories).flat();
  const itemTextBlobs = allItems.map((item) =>
    norm(
      [item.sourceText, item.text, item.normalizedText, item.matchedName]
        .filter(Boolean)
        .join(" ")
    )
  );
  const itemTokenSet = new Set(
    itemTextBlobs.flatMap((blob) =>
      tokenize(blob).filter((t) => !UNCLASSIFIED_CHECK_STOPWORDS.has(t))
    )
  );

  const warnings: string[] = [];
  const lines = normalizedEnglish
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s+/, "").replace(/[.!?]+$/, "").trim())
    .filter(Boolean);

  for (const line of lines) {
    if (line.length < 4 || PURE_CONNECTOR_CLAUSE_REGEX.test(line)) continue;
    const strippedLine = stripFillerIntro(line);
    if (!strippedLine || PURE_CONNECTOR_CLAUSE_REGEX.test(strippedLine)) continue;

    const lineNorm = norm(strippedLine);
    const hasSubstringMatch = itemTextBlobs.some(
      (blob) =>
        blob &&
        (blob.includes(lineNorm) ||
          lineNorm.includes(blob) ||
          (lineNorm.length >= 6 && blob.includes(lineNorm.slice(0, 12))))
    );
    if (hasSubstringMatch) continue;

    const lineTokens = tokenize(strippedLine).filter(
      (t) => !UNCLASSIFIED_CHECK_STOPWORDS.has(t)
    );
    if (lineTokens.length === 0) continue;

    const matchedTokens = lineTokens.filter((t) => itemTokenSet.has(t));
    if (matchedTokens.length === 0) {
      warnings.push(
        `Unclassified clinical statement requires review: "${line}"`
      );
    }
  }

  return warnings;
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

  function pushItem(
    cat: IntakeCategoryKey,
    item: Omit<ExtractedClinicalItem, "id">
  ): ExtractedClinicalItem | null {
    const dedupeKey = norm(item.matchedName ? `${item.matchedName}|${item.polarity || "PRESENT"}` : item.text);
    if (!dedupeKey || seenPerCategory[cat].has(dedupeKey)) return null;
    seenPerCategory[cat].add(dedupeKey);
    const created: ExtractedClinicalItem = {
      ...item,
      id: makeItemId(cat, item.text, item.sourceLabel),
    };
    categories[cat].push(created);
    return created;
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

  const translatedStreams: string[] = [];

  for (const stream of sourceStreams) {
    const streamTextForExtraction =
      stream.type === "PATIENT_HISTORY"
        ? stream.text
        : translateClinicalNarrativeToEnglish(stream.text);

    if (stream.type !== "PATIENT_HISTORY" && streamTextForExtraction) {
      translatedStreams.push(streamTextForExtraction);
    }

    let currentAnchor: string | null = null;
    const sentences = streamTextForExtraction
      .replace(/\r\n/g, "\n")
      .split(/(?:\n+|(?<=[.!?۔])\s+|;\s*)/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      let sentenceAnchor: string | null = null;
      const sentenceModalities: ExtractedClinicalItem[] = [];
      const clauses = splitClauses(sentence);

      const recordSymptomAnchor = (
        cat: "chiefComplaints" | "clinicalSymptoms",
        item: ExtractedClinicalItem | null
      ) => {
        if (!item) return;
        const isPos = item.polarity !== "ABSENT" && item.polarity !== "DENIED";
        if (!isPos) return;
        const label = item.matchedName || item.text;
        if (cat === "chiefComplaints") {
          sentenceAnchor = label;
        } else if (!sentenceAnchor) {
          sentenceAnchor = label;
        }
      };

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

        const maybeAddExplicitThroatSymptom = () => {
          if (isNegated) return;
          const explicitThroatIrritation =
            /\b(?:throat\s+irritation|irritation\s+in\s+(?:the\s+)?throat)\b/i.test(rawClause) ||
            /\b(?:throat\s+irritation|irritation\s+in\s+(?:the\s+)?throat)\b/i.test(normalized.englishText);
          const explicitThroatDiscomfort =
            /\b(?:throat\s+discomfort|discomfort\s+in\s+(?:the\s+)?throat)\b/i.test(rawClause) ||
            /\b(?:throat\s+discomfort|discomfort\s+in\s+(?:the\s+)?throat)\b/i.test(normalized.englishText);
          const explicitThroatSoreness =
            /\b(?:throat\s+soreness|soreness\s+(?:in|of)\s+(?:the\s+)?throat)\b/i.test(rawClause) ||
            /\b(?:throat\s+soreness|soreness\s+(?:in|of)\s+(?:the\s+)?throat)\b/i.test(normalized.englishText);

          const candidateText = explicitThroatIrritation
            ? "Throat irritation"
            : explicitThroatDiscomfort
              ? "Throat discomfort"
              : explicitThroatSoreness
                ? "Throat soreness"
                : null;
          if (!candidateText) return;

          const symMatchExplicit = matchBestClinicalSymptom(
            candidateText,
            library.clinicalSymptoms
          );
          const addedSym = pushItem("clinicalSymptoms", {
            ...commonMeta,
            text: symMatchExplicit?.item.englishName || candidateText,
            normalizedText: candidateText,
            urduText: symMatchExplicit?.item.urduName || normalized.urduText || null,
            matchedId: symMatchExplicit?.item.id ?? null,
            matchedName: symMatchExplicit?.item.englishName ?? null,
            anatomicalLocation: "Throat",
            confidence: resolveConfidence(symMatchExplicit ? symMatchExplicit.confidence : "HIGH"),
          });
          recordSymptomAnchor("clinicalSymptoms", addedSym);
        };

        // If this clause also implies a modality (e.g. "nigalne se dard" -> Pain on swallowing + Worse from swallowing)
        if (normalized.alsoAddModality) {
          const modMatch =
            normalized.alsoAddModality.category === "aggravatingFactors"
              ? matchModalityFactor(normalized.alsoAddModality.text, library.aggravatingFactors)
              : matchModalityFactor(normalized.alsoAddModality.text, library.relievingFactors);
          const addedAlsoMod = pushItem(normalized.alsoAddModality.category, {
            text: normalized.alsoAddModality.text,
            normalizedText: normalized.alsoAddModality.text,
            urduText: normalized.urduText ?? null,
            matchedId: modMatch?.id ?? null,
            matchedName: modMatch?.name ?? null,
            modality: normalized.alsoAddModality.modality,
            polarity,
            timeContext,
            linkedToSymptom: null,
            sourceText: rawClause,
            sourceType: stream.type,
            sourceLabel: stream.label,
            confidence: resolveConfidence(modMatch ? "HIGH" : "MEDIUM"),
            approved: baseApproved,
            aiClassified: true,
          });
          if (addedAlsoMod) sentenceModalities.push(addedAlsoMod);
        }

        // 2. Aggravating Factors (Modalities)
        const aggMatch =
          matchModalityFactor(normalized.englishText, library.aggravatingFactors) ||
          matchModalityFactor(rawClause, library.aggravatingFactors);
        if (
          normalized.categoryHint !== "relievingFactors" &&
          (normalized.categoryHint === "aggravatingFactors" ||
            AGGRAVATION_REGEX.test(rawClause) ||
            AGGRAVATION_REGEX.test(normalized.englishText) ||
            (aggMatch && !RELIEVING_REGEX.test(rawClause) && !RELIEVING_REGEX.test(normalized.englishText)))
        ) {
          const isTimeMod =
            aggMatch?.category === "Time and Periodicity" ||
            /\b(morning|afternoon|evening|night|midnight)\b/i.test(normalized.englishText);
          const addedAgg = pushItem("aggravatingFactors", {
            ...commonMeta,
            text: normalized.englishText,
            matchedId: aggMatch?.id ?? null,
            matchedName: aggMatch?.name ?? null,
            libraryCategory: aggMatch?.category ?? (isTimeMod ? "Time and Periodicity" : null),
            linkedToSymptom: null,
            timeModality: isTimeMod
              ? {
                  period: aggMatch?.name || normalized.modality || timeContext || normalized.englishText,
                  direction: "AGGRAVATION",
                }
              : null,
            urduText: aggMatch?.urduName ?? normalized.urduText ?? null,
            confidence: resolveConfidence(aggMatch ? "HIGH" : "MEDIUM"),
          });
          if (addedAgg) sentenceModalities.push(addedAgg);
          maybeAddExplicitThroatSymptom();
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
          const isTimeMod = /\b(morning|afternoon|evening|night|midnight)\b/i.test(
            normalized.englishText
          );
          const addedRel = pushItem("relievingFactors", {
            ...commonMeta,
            text: normalized.englishText,
            matchedId: relMatch?.id ?? null,
            matchedName: relMatch?.name ?? null,
            libraryCategory: relMatch?.category ?? (isTimeMod ? "Time and Periodicity" : null),
            linkedToSymptom: null,
            timeModality: isTimeMod
              ? {
                  period: normalized.modality || timeContext || normalized.englishText,
                  direction: "AMELIORATION",
                }
              : null,
            urduText: relMatch?.urduName ?? normalized.urduText ?? null,
            confidence: resolveConfidence(relMatch ? "HIGH" : "MEDIUM"),
          });
          if (addedRel) sentenceModalities.push(addedRel);
          maybeAddExplicitThroatSymptom();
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
          const addedCc = pushItem("chiefComplaints", {
            ...commonMeta,
            text: ccMatch.item.name,
            urduText: ccMatch.item.urduName || normalized.urduText || null,
            matchedId: ccMatch.item.id,
            matchedName: ccMatch.item.name,
            isNewCandidate: false,
            confidence: resolveConfidence(ccMatch.confidence),
          });
          recordSymptomAnchor("chiefComplaints", addedCc);
          if (
            !symMatch &&
            normalized.anatomicalLocation === "Head" &&
            normalized.sensation === "Pain"
          ) {
            const addedHeadSym = pushItem("clinicalSymptoms", {
              ...commonMeta,
              text: "Head pain",
              normalizedText: "Head pain",
              urduText: "سر میں درد",
              matchedId: null,
              matchedName: null,
              confidence: resolveConfidence("HIGH"),
            });
            recordSymptomAnchor("clinicalSymptoms", addedHeadSym);
          }
          if (!symMatch) {
            maybeAddExplicitThroatSymptom();
          }
          if (!symMatch && normalized.categoryHint === "chiefComplaints") {
            continue;
          }
        }

        if (symMatch) {
          const addedSym = pushItem("clinicalSymptoms", {
            ...commonMeta,
            text: normalized.englishText,
            urduText: symMatch.item.urduName || normalized.urduText || null,
            matchedId: symMatch.item.id,
            matchedName: symMatch.item.englishName,
            confidence: resolveConfidence(symMatch.confidence),
          });
          recordSymptomAnchor("clinicalSymptoms", addedSym);
          continue;
        }

        if (
          !isNegated &&
          (normalized.categoryHint === "chiefComplaints" ||
            (!/\b(throat\s+pain|pain\s+on\s+swallowing)\b/i.test(normalized.englishText) &&
              COMPLAINT_HINT_REGEX.test(rawClause) &&
              rawClause.split(/\s+/).length <= 4)) &&
          !ccMatch
        ) {
          const addedCcCandidate = pushItem("chiefComplaints", {
            ...commonMeta,
            text: normalized.englishText,
            matchedId: null,
            matchedName: null,
            isNewCandidate: true,
            confidence: resolveConfidence("LOW"),
          });
          recordSymptomAnchor("chiefComplaints", addedCcCandidate);
        } else {
          const addedSymFallback = pushItem("clinicalSymptoms", {
            ...commonMeta,
            text: normalized.englishText,
            matchedId: null,
            matchedName: null,
            confidence: resolveConfidence(stream.type === "DOCUMENT" ? "MEDIUM" : "HIGH"),
          });
          recordSymptomAnchor("clinicalSymptoms", addedSymFallback);
        }
      }

      if (sentenceAnchor) {
        currentAnchor = sentenceAnchor;
      }
      for (const modItem of sentenceModalities) {
        modItem.linkedToSymptom = currentAnchor;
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

  attachRepertoryMatchesAndModalityLinks(categories, library);

  const conflicts = detectConflicts(categories);
  const summaryParts = sourceStreams.map((s) => `[${s.label}]\n${s.text}`);
  const normalizedEnglish =
    translatedStreams.join("\n").trim() || buildNormalizedEnglishSummary(categories);

  const unclassifiedWarnings = detectUnclassifiedClinicalStatements(
    normalizedEnglish,
    categories
  );
  for (const warning of unclassifiedWarnings) {
    if (!missingOrUnclear.includes(warning)) {
      missingOrUnclear.push(warning);
    }
  }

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

  attachRepertoryMatchesAndModalityLinks(categories, library);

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
