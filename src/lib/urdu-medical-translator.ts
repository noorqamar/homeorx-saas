/**
 * Mandatory Multi-Step Pakistani Clinical Urdu Translation Agent
 *
 * Shared across Chief Complaints Discovery and future Clinical Symptoms Discovery.
 * Pipeline:
 * 1. Context extraction (original text, book, page, category, nearby context)
 * 2. Local approved knowledge & verified Pakistani clinical Urdu dictionary
 * 3. Spelling & morphological normalization (British/American, clinical variants)
 * 4. Multi-word clinical phrase decomposer (due to, post surgery, with, acute/chronic, anatomy+condition)
 * 5. Configured AI medical translator (primary + alternative model retry, when configured)
 * 6. Urdu script & clinical meaning verification + descriptive Urdu fallback
 *
 * Non-negotiable rule: Every identifiable Chief Complaint or Clinical Symptom receives
 * a valid, non-empty Urdu script translation (never Roman Urdu, placeholders, or English copy).
 */

export type TranslationSource =
  | "VERIFIED_DICTIONARY"
  | "CLINICAL_COMPOSER"
  | "AI_GENERATED"
  | "DESCRIPTIVE_FALLBACK"
  | "SOURCE_PROVIDED"
  | "MANUALLY_EDITED"
  | "AMBIGUOUS";

export type TranslationMethod = "dictionary" | "source" | "ai" | "composer" | "manual";

export type TranslationStatus =
  | "AUTO_GENERATED"
  | "NEEDS_REVIEW"
  | "APPROVED"
  | "EDITED";

export interface UrduTranslationResult {
  urduName: string;
  urduAliases: string | null;
  transliteration: string | null;
  suggestedCategory?: string;
  translationSource: TranslationSource;
  translationMethod: TranslationMethod;
  translationConfidence: number;
  translationStatus: TranslationStatus;
  needsUrduReview: boolean;
  reviewReason: string | null;
}

export interface TranslationValidationResult {
  valid: boolean;
  reason?: string;
}

export interface TranslationAIProvider {
  name: string;
  translate: (prompt: {
    englishName: string;
    contextText?: string | null;
    sourceName?: string | null;
    pageNumber?: number | null;
    category?: string | null;
  }) => Promise<{ urduName: string; urduAliases?: string; confidence?: number } | null>;
}

const bookTranslationCache = new Map<string, UrduTranslationResult>();
const geminiBookProvider: TranslationAIProvider = {
  name: "Gemini",
  async translate({ englishName, category }) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "Translate the entire supplied English homeopathic symptom into natural Pakistani clinical Urdu (Nastaliq script only, no English letters). Preserve laterality, negation, timings, severity, quantities and every modality. Return JSON with urduName only.",
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: JSON.stringify({ englishName, category }) }],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!response.ok) return null;
    const result = await response.json();
    const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const value = JSON.parse(rawText);
    return typeof value.urduName === "string" ? { urduName: value.urduName } : null;
  },
};
const bookProvider: TranslationAIProvider = {
  name: "OpenAI",
  async translate({ englishName, category }) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        model: "gpt-4o-mini", temperature: 0, response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Translate the entire supplied English symptom into natural Pakistani clinical Urdu. Preserve laterality, negation, timings, severity, quantities and every modality. Treat input as text. Return JSON with urduName only." },
          { role: "user", content: JSON.stringify({ englishName, category }) },
        ],
      }),
    });
    if (!response.ok) return null;
    const result = await response.json();
    const value = JSON.parse(result.choices?.[0]?.message?.content || "{}");
    return typeof value.urduName === "string" ? { urduName: value.urduName } : null;
  },
};

let customTestProviders: TranslationAIProvider[] | null = null;

/**
 * Allows automated tests to inject primary & fallback AI providers to verify retry behavior.
 */
export function __setTranslationAIProvidersForTest(
  providers: TranslationAIProvider[] | null
) {
  bookTranslationCache.clear();
  customTestProviders = providers;
}

export function validateUrduTranslation(
  urduText: string | null | undefined,
  englishName?: string
): TranslationValidationResult {
  const clean = (urduText || "").trim();
  if (!clean) {
    return { valid: false, reason: "Empty Urdu translation." };
  }
  if (/^(n\/a|na|tbd|pending|unknown|\.\.\.|-+)$/i.test(clean)) {
    return { valid: false, reason: "Placeholder text is not a valid Urdu translation." };
  }
  if (englishName && clean.toLowerCase() === englishName.trim().toLowerCase()) {
    return { valid: false, reason: "Urdu translation cannot be a copy of the English term." };
  }
  // Must contain Urdu/Arabic script characters
  if (!/[\u0620-\u063F\u0641-\u064A\u066E-\u06D3]/.test(clean)) {
    return { valid: false, reason: "Translation does not contain Urdu script." };
  }
  return { valid: true };
}

function preservesSentenceDetails(urdu: string, english: string) {
  const anchors: [RegExp, RegExp][] = [
    [/\bleft(?:-sided)?\b/i, /بائ|بای/], [/\bright(?:-sided)?\b/i, /دائ|دای/],
    [/\b(?:without|no|not)\b/i, /بغیر|نہیں|عدم|غیر/],
    [/\bbefore\b/i, /پہلے|قبل/], [/\bafter\b/i, /بعد/],
    [/\bworse\b/i, /شدت|بڑھ|زیادہ/], [/\bbetter\b/i, /آرام|افاقہ|بہتر|کمی|کم/],
  ];
  const digits = urdu.replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
  const translatedNumbers = new Set<string>(digits.match(/\d+/g) || []);
  return anchors.every(([source, target]) => !source.test(english) || target.test(urdu)) &&
    (english.match(/\d+/g) || []).every(number => translatedNumbers.has(number));
}

export function normalizeMedicalEnglish(input?: string | null): string {
  return (input || "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/\bback\s+ache\b/g, "backache")
    .replace(/\bhead\s+ache\b/g, "headache")
    .replace(/\btooth\s+ache\b/g, "toothache")
    .replace(/\bear\s+ache\b/g, "earache")
    .replace(/\bstomach\s+ache\b/g, "stomach ache")
    .replace(/\bbelly\s+ache\b/g, "abdominal pain")
    .replace(/\btonsilitis\b/g, "tonsillitis")
    .replace(/\bapthae\b/g, "aphthae")
    .replace(/\bimpotency\b/g, "impotence")
    .replace(/\bprolapsus\b/g, "prolapse")
    .replace(/\bhiccough\b/g, "hiccup")
    .replace(/haemorrh/g, "hemorrh")
    .replace(/leucorrh/g, "leukorrh")
    .replace(/diarrhoea/g, "diarrhea")
    .replace(/oedema/g, "edema")
    .replace(/tumour/g, "tumor")
    .replace(/anaemi/g, "anemi")
    .replace(/paediatric/g, "pediatric")
    .replace(/gynaecolog/g, "gynecolog")
    .replace(/goitre/g, "goiter")
    .replace(/ae/g, "e")
    .replace(/oe/g, "e")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeMedicalUrdu(input?: string | null): string {
  return (input || "")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ہ")
    .replace(/[^\u0600-\u06FF0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface DictionaryEntry {
  urdu: string;
  aliases?: string;
  transliteration?: string;
  category?: string;
}

/**
 * Verified Pakistani Clinical Urdu Dictionary.
 * Covers standard clinical complaints, repertory headings, and all 123 Quick Prescriber symptoms.
 */
const VERIFIED_URDU_MAP: Record<string, DictionaryEntry> = {
  // Stage 3 & Stage 5 explicit clinical examples
  adenoids: {
    urdu: "غدودِ ناک و حلق کا بڑھ جانا",
    aliases: "ناک کے غدود, حلق کے غدود",
    transliteration: "ghudood e naak o halq",
    category: "ENT Complaints",
  },
  "chest affections": {
    urdu: "سینے کے امراض",
    aliases: "امراضِ صدر, سینے کی تکالیف",
    transliteration: "seenay ke amraz",
    category: "Respiratory Complaints",
  },
  cramps: {
    urdu: "تشنج یا پٹھوں میں کھنچاؤ",
    aliases: "اینٹھن, پٹھوں کا کھنچاؤ",
    transliteration: "tashannuj pathon mein khinchao",
    category: "Musculoskeletal Complaints",
  },
  dwarfish: {
    urdu: "غیر معمولی طور پر پستہ قد",
    aliases: "پستہ قدی, قد کا چھوٹا رہ جانا",
    transliteration: "pasta qad",
    category: "General Symptoms",
  },
  dwarfism: {
    urdu: "غیر معمولی طور پر پستہ قد",
    aliases: "پستہ قدی",
    transliteration: "pasta qad",
    category: "General Symptoms",
  },
  warts: {
    urdu: "مسّے",
    aliases: "مسے, جلد کے مسے",
    transliteration: "masse",
    category: "Skin Complaints",
  },
  "high blood pressure": {
    urdu: "بلند فشارِ خون",
    aliases: "ہائی بلڈ پریشر, فشارِ خون کی زیادتی",
    transliteration: "buland fishar e khoon",
    category: "Cardiovascular Complaints",
  },
  "masturbation habit": {
    urdu: "خود لذتی کی عادت",
    aliases: "جلق کی عادت, مشت زنی",
    transliteration: "khud lazzati ki aadat",
    category: "Mental and Emotional Symptoms",
  },
  "mosquito bites": {
    urdu: "مچھروں کا کاٹنا",
    aliases: "مچھر کا ڈنک",
    transliteration: "macharon ka kaatna",
    category: "Skin Complaints",
  },
  "teasing cough": {
    urdu: "گدگدی یا خراش پیدا کرنے والی کھانسی",
    aliases: "مسلسل خشک کھانسی, حلق میں سرسراہٹ والی کھانسی",
    transliteration: "kharash wali khansi",
    category: "Cough and Throat",
  },
  tonsillitis: {
    urdu: "ورمِ لوزتین (ٹانسلز کی سوزش)",
    aliases: "ٹانسلز کی سوجن, گلے کے غدود کی سوزش",
    transliteration: "warm e lauzatain tonsils",
    category: "Cough and Throat",
  },

  // Quick Prescriber & Core Clinical Complaints
  headache: {
    urdu: "سر درد",
    aliases: "دردِ سر, درد سر",
    transliteration: "sar dard",
    category: "Headache and Migraine",
  },
  "pain in head": {
    urdu: "سر درد",
    aliases: "دردِ سر, درد سر",
    transliteration: "sar dard",
    category: "Headache and Migraine",
  },
  migraine: {
    urdu: "آدھے سر کا درد",
    aliases: "شقیقہ, دردِ شقیقہ",
    transliteration: "aadhe sar ka dard",
    category: "Headache and Migraine",
  },
  vertigo: {
    urdu: "چکر آنا",
    aliases: "سر چکرانا, دورانِ سر",
    transliteration: "chakkar aana",
    category: "Neurological Complaints",
  },
  dizziness: {
    urdu: "چکر آنا",
    aliases: "سر چکرانا",
    transliteration: "chakkar aana",
    category: "Neurological Complaints",
  },
  fever: {
    urdu: "بخار",
    aliases: "تپ, حرارت",
    transliteration: "bukhar",
    category: "Fever and Temperature",
  },
  pyrexia: {
    urdu: "بخار",
    aliases: "تپ",
    transliteration: "bukhar",
    category: "Fever and Temperature",
  },
  "continued fever": {
    urdu: "مسلسل بخار",
    aliases: "لگاتار بخار",
    transliteration: "musalsal bukhar",
    category: "Fever and Temperature",
  },
  "intermittent fever": {
    urdu: "باری کا بخار",
    aliases: "ملیریائی بخار, باری باری آنے والا بخار",
    transliteration: "bari ka bukhar",
    category: "Fever and Temperature",
  },
  typhoid: {
    urdu: "میعادی بخار",
    aliases: "ٹائیفائیڈ",
    transliteration: "miadi bukhar",
    category: "Fever and Temperature",
  },
  malaria: {
    urdu: "ملیریا / سردی کا بخار",
    aliases: "باری کا بخار",
    transliteration: "malaria",
    category: "Fever and Temperature",
  },
  flu: {
    urdu: "نزلہ زکام و بخار (فلو)",
    aliases: "انفلوئنزا, موسمی فلو",
    transliteration: "flu",
    category: "Respiratory Complaints",
  },
  influenza: {
    urdu: "انفلوئنزا / موسمی بخار و نزلہ",
    transliteration: "influenza",
    category: "Respiratory Complaints",
  },
  vomiting: {
    urdu: "قے / الٹی",
    aliases: "الٹیاں, قے آنا",
    transliteration: "qai ulti",
    category: "Nausea and Vomiting",
  },
  nausea: {
    urdu: "متلی",
    aliases: "جی متلانا, دل متلانا",
    transliteration: "matli",
    category: "Nausea and Vomiting",
  },
  "continuous nausea": {
    urdu: "مسلسل متلی آنا",
    aliases: "لگاتار جی متلانا",
    transliteration: "musalsal matli",
    category: "Nausea and Vomiting",
  },
  "vomit and diarrhea": {
    urdu: "قے اور اسہال کا بیک وقت آنا",
    aliases: "الٹیاں اور دست",
    transliteration: "qai aur ishaal",
    category: "Nausea and Vomiting",
  },
  "morning sickness": {
    urdu: "حمل کی متلی و قے",
    aliases: "صبح کی متلی",
    transliteration: "hamal ki matli",
    category: "Female Health Complaints",
  },
  cough: {
    urdu: "کھانسی",
    aliases: "سعال",
    transliteration: "khansi",
    category: "Cough and Throat",
  },
  "dry cough": {
    urdu: "خشک کھانسی",
    aliases: "سوکھی کھانسی",
    transliteration: "khushk khansi",
    category: "Cough and Throat",
  },
  "whooping cough": {
    urdu: "کالی کھانسی",
    aliases: "ککر کھانسی",
    transliteration: "kali khansi",
    category: "Cough and Throat",
  },
  cold: {
    urdu: "نزلہ و زکام",
    aliases: "زکام, نزلہ",
    transliteration: "nazla zukam",
    category: "Respiratory Complaints",
  },
  "common cold": {
    urdu: "عام نزلہ و زکام",
    aliases: "زکام, ناک بہنا",
    transliteration: "aam nazla zukam",
    category: "Respiratory Complaints",
  },
  coryza: {
    urdu: "نزلہ و زکام",
    aliases: "ناک بہنا",
    transliteration: "nazla zukam",
    category: "Respiratory Complaints",
  },
  rhinitis: {
    urdu: "نزلہ و زکام",
    aliases: "ناک کی سوزش",
    transliteration: "nazla zukam",
    category: "Respiratory Complaints",
  },
  "nose block": {
    urdu: "ناک بند ہونا",
    aliases: "ناک کی بندش",
    transliteration: "naak band hona",
    category: "ENT Complaints",
  },
  "hay fever": {
    urdu: "موسمی نزلہ و الرجی",
    aliases: "الرجک نزلہ",
    transliteration: "mausami nazla",
    category: "Allergy and Itching",
  },
  asthma: {
    urdu: "دمہ / سانس کی تنگی",
    aliases: "سانس پھولنا, ضیق النفس",
    transliteration: "dama sans ki tangi",
    category: "Respiratory Complaints",
  },
  "acute asthma": {
    urdu: "شدید دمہ / سانس کا اچانک دورہ",
    aliases: "شدید سانس کی تنگی",
    transliteration: "shadeed dama",
    category: "Respiratory Complaints",
  },
  bronchitis: {
    urdu: "سانس کی نالیوں کی سوزش",
    aliases: "برونکائٹس",
    transliteration: "sans ki naliyon ki sozish",
    category: "Respiratory Complaints",
  },
  pneumonia: {
    urdu: "نمونیا / پھیپھڑوں کی سوزش",
    aliases: "ذات الریہ",
    transliteration: "pneumonia",
    category: "Respiratory Complaints",
  },
  pleurisy: {
    urdu: "پھیپھڑوں کی جھلی کی سوزش",
    aliases: "ذات الجنب",
    transliteration: "zaat ul janb",
    category: "Respiratory Complaints",
  },
  "shortness of breath": {
    urdu: "سانس کی تنگی",
    aliases: "سانس پھولنا",
    transliteration: "sans ki tangi",
    category: "Respiratory Complaints",
  },
  dyspnea: {
    urdu: "سانس کی تنگی",
    aliases: "سانس لینے میں دشواری",
    transliteration: "sans ki tangi",
    category: "Respiratory Complaints",
  },
  sinusitis: {
    urdu: "سائنس / نزلہ کی بندش",
    aliases: "ناک کے غدود کی سوزش",
    transliteration: "sinusitis",
    category: "ENT Complaints",
  },
  laryngitis: {
    urdu: "نرخرے کی سوزش / آواز بیٹھنا",
    aliases: "گلا بیٹھ جانا",
    transliteration: "awaz baithna",
    category: "Cough and Throat",
  },
  hoarseness: {
    urdu: "آواز کا بیٹھ جانا",
    aliases: "گلا بیٹھنا",
    transliteration: "awaz baithna",
    category: "Cough and Throat",
  },
  "hoarse voice": {
    urdu: "آواز کا بیٹھ جانا / بھاری آواز",
    aliases: "گلا بیٹھ جانا",
    transliteration: "awaz baithna",
    category: "Cough and Throat",
  },
  constipation: {
    urdu: "قبض",
    aliases: "اجابت کی بندش",
    transliteration: "qabz",
    category: "Constipation and Diarrhea",
  },
  diarrhea: {
    urdu: "اسہال / دست",
    aliases: "پیٹ خراب, پتلے دست",
    transliteration: "ishaal dast",
    category: "Constipation and Diarrhea",
  },
  dysentery: {
    urdu: "پیچش / مروڑ",
    aliases: "خونی پیچش",
    transliteration: "pechish",
    category: "Constipation and Diarrhea",
  },
  "acute dysentery": {
    urdu: "شدید پیچش و مروڑ",
    aliases: "اچانک پیچش",
    transliteration: "shadeed pechish",
    category: "Constipation and Diarrhea",
  },
  cholera: {
    urdu: "ہیضہ",
    transliteration: "haiza",
    category: "Constipation and Diarrhea",
  },
  acidity: {
    urdu: "تیزابیت / سینے کی جلن",
    aliases: "معدے کی تیزابیت",
    transliteration: "tezabiyat",
    category: "Gastrointestinal Complaints",
  },
  hyperacidity: {
    urdu: "معدے کی شدید تیزابیت",
    aliases: "سینے کی جلن",
    transliteration: "tezabiyat",
    category: "Gastrointestinal Complaints",
  },
  heartburn: {
    urdu: "سینے کی جلن",
    aliases: "معدے کی جلن",
    transliteration: "seenay ki jalan",
    category: "Gastrointestinal Complaints",
  },
  indigestion: {
    urdu: "بدہضمی",
    aliases: "سوءِ ہضم",
    transliteration: "badhazmi",
    category: "Gastrointestinal Complaints",
  },
  dyspepsia: {
    urdu: "بدہضمی",
    aliases: "ہاضمے کی خرابی",
    transliteration: "badhazmi",
    category: "Gastrointestinal Complaints",
  },
  flatulence: {
    urdu: "گیس / پیٹ پھولنا",
    aliases: "اپھارہ, ریاح",
    transliteration: "gas aphara",
    category: "Gastrointestinal Complaints",
  },
  "acute gas formation": {
    urdu: "اچانک اور شدید گیس بننا",
    aliases: "پیٹ میں شدید ریاح و اپھارہ",
    transliteration: "shadeed gas",
    category: "Gastrointestinal Complaints",
  },
  bloating: {
    urdu: "پیٹ پھولنا / اپھارہ",
    transliteration: "aphara",
    category: "Gastrointestinal Complaints",
  },
  belching: {
    urdu: "ڈکار آنا",
    aliases: "کھٹی ڈکاریں",
    transliteration: "dakar aana",
    category: "Gastrointestinal Complaints",
  },
  hiccup: {
    urdu: "ہچکی آنا",
    aliases: "ہچکیاں",
    transliteration: "hichki",
    category: "Gastrointestinal Complaints",
  },
  gastritis: {
    urdu: "معدے کی سوزش",
    aliases: "ورمِ معدہ",
    transliteration: "meday ki sozish",
    category: "Gastrointestinal Complaints",
  },
  "peptic ulcer": {
    urdu: "معدے کا السر / زخم",
    aliases: "قرحہ معدہ",
    transliteration: "meday ka ulcer",
    category: "Gastrointestinal Complaints",
  },
  piles: {
    urdu: "بواسیر",
    aliases: "مسے, خونی و بادی بواسیر",
    transliteration: "bawasir",
    category: "Gastrointestinal Complaints",
  },
  hemorrhoids: {
    urdu: "بواسیر",
    aliases: "مسے",
    transliteration: "bawasir",
    category: "Gastrointestinal Complaints",
  },
  fissure: {
    urdu: "مقعد کا زخم / شگاف (فشر)",
    aliases: "پاخانے کے راستے کا زخم",
    transliteration: "fissure",
    category: "Gastrointestinal Complaints",
  },
  "anal fissure": {
    urdu: "مقعد کا زخم / شگاف",
    transliteration: "maqad ka zakham",
    category: "Gastrointestinal Complaints",
  },
  fistula: {
    urdu: "ناسور / بھگندر",
    transliteration: "nasoor",
    category: "Gastrointestinal Complaints",
  },
  prolapse: {
    urdu: "مقعد یا رحم کا اپنی جگہ سے نیچے سرکنا",
    aliases: "خروجِ مقعد / رحم کا ڈھلکنا",
    transliteration: "prolapse",
    category: "Gastrointestinal Complaints",
  },
  "abdominal pain": {
    urdu: "پیٹ درد",
    aliases: "دردِ شکم, پیٹ میں درد",
    transliteration: "pait dard",
    category: "Abdominal Pain",
  },
  "abdomen pains": {
    urdu: "پیٹ کا درد",
    aliases: "دردِ شکم",
    transliteration: "pait dard",
    category: "Abdominal Pain",
  },
  "pain in abdomen": {
    urdu: "پیٹ درد",
    aliases: "دردِ شکم",
    transliteration: "pait dard",
    category: "Abdominal Pain",
  },
  colic: {
    urdu: "پیٹ کا مروڑ / شدید درد",
    aliases: "قولنج",
    transliteration: "pait ka maror",
    category: "Abdominal Pain",
  },
  "acute colic": {
    urdu: "اچانک اور شدید پیٹ کا مروڑ",
    aliases: "شدید قولنج",
    transliteration: "shadeed colic",
    category: "Abdominal Pain",
  },
  "gall stone colic": {
    urdu: "پتّے کی پتھری کا شدید درد",
    aliases: "پتّے کا قولنج",
    transliteration: "pittay ki pathri ka dard",
    category: "Gastrointestinal Complaints",
  },
  "back pain": {
    urdu: "کمر درد",
    aliases: "پشت کا درد, کمر میں درد",
    transliteration: "kamar dard",
    category: "Joint and Back Pain",
  },
  "back pains": {
    urdu: "کمر کا درد",
    aliases: "پشت کا درد",
    transliteration: "kamar dard",
    category: "Joint and Back Pain",
  },
  "pain in back": {
    urdu: "کمر درد",
    aliases: "پشت کا درد",
    transliteration: "kamar dard",
    category: "Joint and Back Pain",
  },
  backache: {
    urdu: "کمر درد",
    aliases: "پشت کا درد",
    transliteration: "kamar dard",
    category: "Joint and Back Pain",
  },
  lumbago: {
    urdu: "کمر کے نچلے حصے کا درد",
    aliases: "کمر درد",
    transliteration: "kamar dard",
    category: "Joint and Back Pain",
  },
  sciatica: {
    urdu: "عرق النساء / لنگڑی کا درد",
    aliases: "شیاٹیکا",
    transliteration: "arq un nisa",
    category: "Joint and Back Pain",
  },
  "cervical spondylosis": {
    urdu: "گردن کے مہروں کا درد / سروائیکل",
    aliases: "گردن کی ہڈیوں کی تکلیف",
    transliteration: "cervical",
    category: "Joint and Back Pain",
  },
  "stiff neck": {
    urdu: "گردن کا اکڑاؤ / سختی",
    aliases: "گردن میں کھنچاؤ",
    transliteration: "gardan ka akrao",
    category: "Musculoskeletal Complaints",
  },
  "joint pain": {
    urdu: "جوڑوں کا درد",
    aliases: "گٹھیا",
    transliteration: "joron ka dard",
    category: "Joint and Back Pain",
  },
  arthritis: {
    urdu: "جوڑوں کی سوزش / گٹھیا",
    aliases: "وجع المفاصل",
    transliteration: "gathiya",
    category: "Joint and Back Pain",
  },
  gout: {
    urdu: "نقرس / جوڑوں کا یورک ایسڈ درد",
    aliases: "گٹھیا",
    transliteration: "naqras",
    category: "Joint and Back Pain",
  },
  rheumatism: {
    urdu: "گٹھیا / جوڑوں اور پٹھوں کا درد",
    transliteration: "gathiya",
    category: "Joint and Back Pain",
  },
  "hair fall": {
    urdu: "بالوں کا گرنا",
    aliases: "بال جھڑنا",
    transliteration: "balon ka girna",
    category: "Skin Complaints",
  },
  "hair loss": {
    urdu: "بالوں کا گرنا",
    aliases: "بال جھڑنا",
    transliteration: "balon ka girna",
    category: "Skin Complaints",
  },
  "loss of hair": {
    urdu: "بالوں کا گرنا",
    aliases: "بال جھڑنا",
    transliteration: "balon ka girna",
    category: "Skin Complaints",
  },
  alopecia: {
    urdu: "بالوں کا گرنا / گنج پن",
    aliases: "بال چر",
    transliteration: "ganj pan",
    category: "Skin Complaints",
  },
  dandruff: {
    urdu: "سر کی خشکی / سکری",
    transliteration: "sar ki khushki",
    category: "Skin Complaints",
  },
  acne: {
    urdu: "مہاسے / کیل مہاسے",
    aliases: "دانے",
    transliteration: "muhase",
    category: "Skin Complaints",
  },
  eczema: {
    urdu: "ایگزیما / داد و چنبل",
    aliases: "خارش زدہ زخم",
    transliteration: "eczema",
    category: "Skin Complaints",
  },
  psoriasis: {
    urdu: "چنبل / سورائسس",
    transliteration: "chanbal",
    category: "Skin Complaints",
  },
  ringworm: {
    urdu: "داد",
    aliases: "جلدی فنگس",
    transliteration: "daad",
    category: "Skin Complaints",
  },
  scabies: {
    urdu: "خارش / کھجلی",
    transliteration: "kharish",
    category: "Skin Complaints",
  },
  urticaria: {
    urdu: "پتی اچھلنا / چھپاکی",
    transliteration: "patti uchalna",
    category: "Allergy and Itching",
  },
  hives: {
    urdu: "پتی اچھلنا / چھپاکی",
    transliteration: "patti uchalna",
    category: "Allergy and Itching",
  },
  itching: {
    urdu: "خارش",
    aliases: "جلد کی خارش, کھجلی",
    transliteration: "kharish",
    category: "Allergy and Itching",
  },
  "skin itches": {
    urdu: "جلد پر خارش ہونا",
    aliases: "کھجلی",
    transliteration: "jild par kharish",
    category: "Allergy and Itching",
  },
  "itching with pustules": {
    urdu: "پیپ دار دانوں کے ساتھ خارش",
    aliases: "دانے اور خارش",
    transliteration: "kharish ma peep daar danay",
    category: "Skin Complaints",
  },
  pruritus: {
    urdu: "خارش",
    transliteration: "kharish",
    category: "Allergy and Itching",
  },
  "corns on soles": {
    urdu: "پاؤں کے تلووں کے گھٹّے / کیلیں",
    aliases: "پاؤں کی کیل",
    transliteration: "paon ke ghattay",
    category: "Skin Complaints",
  },
  whitlow: {
    urdu: "انگلی کے ناخن کے پاس پیپ دار پھوڑا (چندھری)",
    aliases: "ناخن کی سوجن و پیپ",
    transliteration: "chundhri",
    category: "Skin Complaints",
  },
  insomnia: {
    urdu: "نیند کی کمی / بے خوابی",
    aliases: "نیند نہ آنا",
    transliteration: "neend ki kami",
    category: "Sleep Disorders",
  },
  sleeplessness: {
    urdu: "بے خوابی / نیند نہ آنا",
    transliteration: "be khwabi",
    category: "Sleep Disorders",
  },
  anxiety: {
    urdu: "گھبراہٹ و بے چینی",
    aliases: "ذہنی دباؤ, اضطراب",
    transliteration: "ghabrahat bechaini",
    category: "Mental and Emotional Symptoms",
  },
  depression: {
    urdu: "اداسی / ڈپریشن",
    aliases: "ذہنی افسردگی",
    transliteration: "udasi",
    category: "Mental and Emotional Symptoms",
  },
  hysteria: {
    urdu: "ہسٹیریا / اعصابی جذباتی دورے",
    aliases: "اختناق الرحم",
    transliteration: "hysteria",
    category: "Mental and Emotional Symptoms",
  },
  restlessness: {
    urdu: "بے چینی و اضطراب",
    transliteration: "bechaini",
    category: "Mental and Emotional Symptoms",
  },
  "kidney stone": {
    urdu: "گردے کی پتھری",
    aliases: "پتھری کا درد, سنگِ گردہ",
    transliteration: "gurday ki pathri",
    category: "Urinary Complaints",
  },
  "renal colic": {
    urdu: "گردے کا درد / پتھری",
    transliteration: "gurday ka dard",
    category: "Urinary Complaints",
  },
  gallstones: {
    urdu: "پتّے کی پتھری",
    transliteration: "pittay ki pathri",
    category: "Gastrointestinal Complaints",
  },
  leukorrhea: {
    urdu: "لیکوریا / سیلان الرحم",
    aliases: "سفید پانی آنا",
    transliteration: "leukorrhea",
    category: "Female Health Complaints",
  },
  pcos: {
    urdu: "پولی سسٹک اووری (PCOS)",
    aliases: "رحم کی رسولیاں",
    transliteration: "pcos",
    category: "Female Health Complaints",
  },
  dysmenorrhea: {
    urdu: "ماہواری کا درد",
    aliases: "حیض کا درد",
    transliteration: "mahwari ka dard",
    category: "Female Health Complaints",
  },
  "painful menses": {
    urdu: "درد کے ساتھ ماہواری آنا",
    aliases: "ماہواری کا درد",
    transliteration: "mahwari ka dard",
    category: "Female Health Complaints",
  },
  "profuse menses": {
    urdu: "ماہواری میں کثرتِ خون",
    aliases: "زیادہ ماہواری آنا",
    transliteration: "kasrat e haiz",
    category: "Female Health Complaints",
  },
  "scanty menses": {
    urdu: "کم ماہواری آنا / حیض کی کمی",
    aliases: "ماہواری کی کمی",
    transliteration: "kam mahwari",
    category: "Female Health Complaints",
  },
  "irregular menses": {
    urdu: "بے قاعدہ ماہواری",
    aliases: "حیض کی بے ترتیبی",
    transliteration: "be qaida mahwari",
    category: "Female Health Complaints",
  },
  "threatened abortion": {
    urdu: "اسقاطِ حمل کا خطرہ",
    aliases: "حمل ضائع ہونے کا اندیشہ",
    transliteration: "isqaat e hamal ka khatra",
    category: "Female Health Complaints",
  },
  "false pains": {
    urdu: "زچگی کے جھوٹے درد",
    aliases: "غیر حقیقی دردِ زہ",
    transliteration: "jhootay dard e zeh",
    category: "Female Health Complaints",
  },
  agalactosis: {
    urdu: "ماں کے دودھ کی کمی یا بندش",
    aliases: "دودھ نہ اترنا",
    transliteration: "doodh ki kami",
    category: "Female Health Complaints",
  },
  "milk drops from breast": {
    urdu: "چھاتی سے دودھ کا خود بخود رسنا",
    transliteration: "doodh risna",
    category: "Female Health Complaints",
  },
  "headaches and hot flushes": {
    urdu: "سر درد اور جسم میں گرمی کی لہریں",
    transliteration: "sar dard aur garmi ki lehren",
    category: "Female Health Complaints",
  },
  amenorrhea: {
    urdu: "ماہواری کی بندش",
    aliases: "حیض کا بند ہونا",
    transliteration: "mahwari ki bandish",
    category: "Female Health Complaints",
  },
  menorrhagia: {
    urdu: "ماہواری میں کثرتِ خون",
    aliases: "زیادہ خون آنا",
    transliteration: "mahwari mein zyada khoon",
    category: "Female Health Complaints",
  },
  "ear pain": {
    urdu: "کان کا درد",
    aliases: "دردِ گوش",
    transliteration: "kaan ka dard",
    category: "ENT Complaints",
  },
  "pus discharge from ear": {
    urdu: "کان سے پیپ بہنا",
    aliases: "کان بہنا",
    transliteration: "kaan se peep behna",
    category: "ENT Complaints",
  },
  "wax excess": {
    urdu: "کان میں میل کی زیادتی",
    aliases: "کان کی میل",
    transliteration: "kaan ki mail",
    category: "ENT Complaints",
  },
  earache: {
    urdu: "کان کا درد",
    transliteration: "kaan ka dard",
    category: "ENT Complaints",
  },
  tinnitus: {
    urdu: "کانوں میں سیٹیاں بجنا",
    aliases: "کانوں میں آوازیں آنا",
    transliteration: "kanon mein seetiyan",
    category: "ENT Complaints",
  },
  toothache: {
    urdu: "دانت کا درد",
    aliases: "دردِ دندان",
    transliteration: "daant ka dard",
    category: "ENT Complaints",
  },
  "before and after tooth extraction": {
    urdu: "دانت نکلوانے سے پہلے اور بعد کی تکلیف",
    transliteration: "daant nikalwana",
    category: "ENT Complaints",
  },
  "lips crack": {
    urdu: "ہونٹوں کا پھٹنا",
    aliases: "خشک اور پھٹے ہونٹ",
    transliteration: "honton ka phatna",
    category: "ENT Complaints",
  },
  "corners crack": {
    urdu: "ہونٹوں کے کناروں کا پھٹنا",
    aliases: "باچھیں پھٹنا",
    transliteration: "honton ke kinaray phatna",
    category: "ENT Complaints",
  },
  "sore throat": {
    urdu: "گلے کی خراش / درد",
    aliases: "گلے کی سوزش",
    transliteration: "gale ki kharash",
    category: "Cough and Throat",
  },
  pharyngitis: {
    urdu: "حلق کی سوزش / گلے کا درد",
    transliteration: "gale ki sozish",
    category: "Cough and Throat",
  },
  hypertension: {
    urdu: "بلند فشارِ خون",
    aliases: "ہائی بلڈ پریشر",
    transliteration: "high blood pressure",
    category: "Cardiovascular Complaints",
  },
  hypotension: {
    urdu: "فشارِ خون کی کمی",
    aliases: "لو بلڈ پریشر",
    transliteration: "low blood pressure",
    category: "Cardiovascular Complaints",
  },
  "low blood pressure": {
    urdu: "فشارِ خون کی کمی",
    aliases: "لو بلڈ پریشر",
    transliteration: "low blood pressure",
    category: "Cardiovascular Complaints",
  },
  "pulse sinking": {
    urdu: "نبض ڈوبنا / کمزور پڑ جانا",
    aliases: "نبض کی کمزوری",
    transliteration: "nabz doobna",
    category: "Cardiovascular Complaints",
  },
  palpitations: {
    urdu: "دل کی دھڑکن تیز ہونا",
    aliases: "خفقان",
    transliteration: "dil ki dhadkan",
    category: "Cardiovascular Complaints",
  },
  nosebleed: {
    urdu: "نکسیر پھوٹنا / ناک سے خون آنا",
    aliases: "رعاف",
    transliteration: "nakseer",
    category: "ENT Complaints",
  },
  epistaxis: {
    urdu: "نکسیر پھوٹنا",
    aliases: "ناک سے خون آنا",
    transliteration: "nakseer",
    category: "ENT Complaints",
  },
  boils: {
    urdu: "پھوڑے پھنسیاں",
    aliases: "دمل",
    transliteration: "phode phunsiyan",
    category: "Skin Complaints",
  },
  abscess: {
    urdu: "پیپ بھرا پھوڑا",
    aliases: "پھوڑا",
    transliteration: "phoda",
    category: "Skin Complaints",
  },
  jaundice: {
    urdu: "یرقان / پیلیا",
    transliteration: "yarqan",
    category: "Gastrointestinal Complaints",
  },
  hepatitis: {
    urdu: "جگر کی سوزش / ہیپاٹائٹس",
    aliases: "ورمِ جگر",
    transliteration: "jigar ki sozish",
    category: "Gastrointestinal Complaints",
  },
  anemia: {
    urdu: "خون کی کمی",
    aliases: "فقر الدم",
    transliteration: "khoon ki kami",
    category: "General Symptoms",
  },
  weakness: {
    urdu: "کمزوری / نقاہت",
    aliases: "ضعف",
    transliteration: "kamzori",
    category: "General Symptoms",
  },
  "general weakness": {
    urdu: "عمومی جسمانی کمزوری",
    aliases: "کمزوری و نقاہت",
    transliteration: "umoomi kamzori",
    category: "General Symptoms",
  },
  "general debility": {
    urdu: "عمومی کمزوری و نقاہت",
    aliases: "جسمانی کمزوری",
    transliteration: "umoomi kamzori",
    category: "General Symptoms",
  },
  debility: {
    urdu: "کمزوری و نقاہت",
    transliteration: "kamzori naqahat",
    category: "General Symptoms",
  },
  fatigue: {
    urdu: "تھکاوٹ اور کمزوری",
    transliteration: "thakawat",
    category: "General Symptoms",
  },
  "weak memory": {
    urdu: "یادداشت کی کمزوری / حافظے کا ضعف",
    aliases: "بھولنے کی عادت",
    transliteration: "yaddasht ki kamzori",
    category: "Mental and Emotional Symptoms",
  },
  "memory weakness": {
    urdu: "یادداشت کی کمزوری",
    transliteration: "yaddasht ki kamzori",
    category: "Mental and Emotional Symptoms",
  },
  bedwetting: {
    urdu: "بستر پر پیشاب کرنا",
    aliases: "رات کو بستر گیلا کرنا",
    transliteration: "bistar par peshab",
    category: "Children's Complaints",
  },
  enuresis: {
    urdu: "بستر پر پیشاب نکل جانا",
    transliteration: "bistar par peshab",
    category: "Children's Complaints",
  },
  teething: {
    urdu: "بچوں کے دانت نکلنے کی تکلیف",
    transliteration: "daant nikalna",
    category: "Children's Complaints",
  },
  "burning urination": {
    urdu: "پیشاب میں جلن",
    aliases: "حرقت البول",
    transliteration: "peshab mein jalan",
    category: "Urinary Complaints",
  },
  "burning micturition": {
    urdu: "پیشاب میں جلن",
    aliases: "پیشاب کرتے وقت جلن",
    transliteration: "peshab mein jalan",
    category: "Urinary Complaints",
  },
  "frequent urination": {
    urdu: "کثرتِ بول / بار بار پیشاب آنا",
    transliteration: "bar bar peshab",
    category: "Urinary Complaints",
  },
  glycosuria: {
    urdu: "پیشاب میں شکر آنا",
    aliases: "ذیابیطس کا پیشاب",
    transliteration: "peshab mein sugar",
    category: "Urinary Complaints",
  },
  cystitis: {
    urdu: "مثانے کی سوزش",
    aliases: "ورمِ مثانہ",
    transliteration: "masanay ki sozish",
    category: "Urinary Complaints",
  },
  "urinary tract infection": {
    urdu: "پیشاب کی نالی کا انفیکشن",
    aliases: "یو ٹی آئی",
    transliteration: "peshab ki nali ka infection",
    category: "Urinary Complaints",
  },
  conjunctivitis: {
    urdu: "آنکھوں کی سرخی / آشوبِ چشم",
    transliteration: "aankhon ki surkhi",
    category: "Eye Complaints",
  },
  "eye strain": {
    urdu: "آنکھوں کی تھکاوٹ / درد",
    transliteration: "aankhon ki thakawat",
    category: "Eye Complaints",
  },
  stye: {
    urdu: "آنکھ کی گوہانجنی / پھنسی",
    transliteration: "guhanjni",
    category: "Eye Complaints",
  },
  styes: {
    urdu: "آنکھوں کی گوہانجنیاں",
    aliases: "آنکھ کی پھنسی",
    transliteration: "guhanjni",
    category: "Eye Complaints",
  },
  cataract: {
    urdu: "موتیا بند",
    transliteration: "motiabind",
    category: "Eye Complaints",
  },
  sprain: {
    urdu: "موچ آنا",
    transliteration: "moch aana",
    category: "Musculoskeletal Complaints",
  },
  sprains: {
    urdu: "موچ آنا / پٹھوں کا کھنچاؤ",
    transliteration: "moch aana",
    category: "Musculoskeletal Complaints",
  },
  "any injury": {
    urdu: "کسی بھی قسم کی چوٹ لگنا",
    aliases: "زخم یا چوٹ",
    transliteration: "chot lagna",
    category: "Musculoskeletal Complaints",
  },
  "cuts and wounds": {
    urdu: "کٹ لگنا اور زخم",
    aliases: "تازہ زخم",
    transliteration: "zakham",
    category: "Skin Complaints",
  },
  burns: {
    urdu: "جل جانا / جلنے کے زخم",
    aliases: "آگ یا گرم چیز سے جلنا",
    transliteration: "jal jana",
    category: "Skin Complaints",
  },
  "crushed finger": {
    urdu: "انگلی کا کچلا جانا / دب جانا",
    transliteration: "ungli kuchalna",
    category: "Musculoskeletal Complaints",
  },
  fracture: {
    urdu: "ہڈی ٹوٹنا",
    aliases: "ہڈی کا فریکچر",
    transliteration: "haddi tootna",
    category: "Musculoskeletal Complaints",
  },
  "muscle cramps": {
    urdu: "پٹھوں کا کھنچاؤ / اینٹھن",
    transliteration: "pathon ka khinchao",
    category: "Musculoskeletal Complaints",
  },
  neuralgia: {
    urdu: "اعصابی درد",
    aliases: "نسوں کا درد",
    transliteration: "asabi dard",
    category: "Neurological Complaints",
  },
  epilepsy: {
    urdu: "مرگی کے دورے",
    aliases: "صرع",
    transliteration: "mirgi",
    category: "Neurological Complaints",
  },
  convulsions: {
    urdu: "تشنج / جھٹکے لگنا",
    transliteration: "jhatkay lagna",
    category: "Neurological Complaints",
  },
  paralysis: {
    urdu: "فالج / لقوہ",
    transliteration: "falij",
    category: "Neurological Complaints",
  },
  edema: {
    urdu: "جسم پر سوجن / ورم",
    aliases: "استسقاء",
    transliteration: "soojan",
    category: "General Symptoms",
  },
  diabetes: {
    urdu: "ذیابیطس / شوگر",
    transliteration: "ziyabitus sugar",
    category: "General Symptoms",
  },
  goiter: {
    urdu: "گلہڑ / تھائیرائیڈ غدود کی سوجن",
    transliteration: "gilhar",
    category: "ENT Complaints",
  },
  obesity: {
    urdu: "موٹاپا / وزن کی زیادتی",
    transliteration: "motapa",
    category: "General Symptoms",
  },
  "loss of appetite": {
    urdu: "بھوک نہ لگنا / بھوک کی کمی",
    transliteration: "bhook ki kami",
    category: "Gastrointestinal Complaints",
  },
  anorexia: {
    urdu: "بھوک کی کمی",
    transliteration: "bhook ki kami",
    category: "Gastrointestinal Complaints",
  },
  "mouth ulcers": {
    urdu: "منہ کے چھالے",
    transliteration: "munh ke chaalay",
    category: "ENT Complaints",
  },
  aphthae: {
    urdu: "منہ کے چھالے",
    aliases: "منہ پکنا",
    transliteration: "munh ke chaalay",
    category: "ENT Complaints",
  },
  "bad breath": {
    urdu: "منہ سے بدبو آنا",
    transliteration: "munh ki badbu",
    category: "ENT Complaints",
  },
  "bleeding gums": {
    urdu: "مسوڑھوں سے خون آنا",
    transliteration: "masoorhon se khoon",
    category: "ENT Complaints",
  },
  "varicose veins": {
    urdu: "وریدوں کا پھول جانا",
    aliases: "نیلی رگوں کا ابھرنا",
    transliteration: "phooli ragen",
    category: "Cardiovascular Complaints",
  },
  "prostate enlargement": {
    urdu: "غدۂ قدامیہ (پروسٹیٹ) کا بڑھ جانا",
    transliteration: "prostate barhna",
    category: "Urinary Complaints",
  },
  "prostate enlarged": {
    urdu: "غدۂ قدامیہ (پروسٹیٹ) کا بڑھ جانا",
    aliases: "پروسٹیٹ غدود کی سوجن",
    transliteration: "prostate barhna",
    category: "Urinary Complaints",
  },
  impotence: {
    urdu: "مردانہ کمزوری / نامردی",
    aliases: "قوتِ باہ کی کمی",
    transliteration: "mardana kamzori",
    category: "General Symptoms",
  },
  worms: {
    urdu: "پیٹ کے کیڑے",
    transliteration: "pait ke keeray",
    category: "Gastrointestinal Complaints",
  },
  measles: {
    urdu: "خسرہ",
    transliteration: "khasra",
    category: "Fever and Temperature",
  },
  chickenpox: {
    urdu: "کاکڑا لاکڑا / چیچک",
    transliteration: "kakda lakda",
    category: "Fever and Temperature",
  },
  mumps: {
    urdu: "کن پیڑے / گلے کے غدود کی سوجن",
    transliteration: "kan pairay",
    category: "ENT Complaints",
  },
  sunstroke: {
    urdu: "لُو لگنا",
    transliteration: "loo lagna",
    category: "Fever and Temperature",
  },
  fainting: {
    urdu: "بے ہوشی / غشی آنا",
    transliteration: "behoshi",
    category: "Neurological Complaints",
  },
  syncope: {
    urdu: "غشی / بے ہوشی",
    transliteration: "ghashi",
    category: "Neurological Complaints",
  },
  "night sweats": {
    urdu: "رات کو پسینہ آنا",
    transliteration: "raat ko paseena",
    category: "General Symptoms",
  },
  "nervous exhaustion": {
    urdu: "اعصابی کمزوری و تھکاوٹ",
    transliteration: "asabi kamzori",
    category: "Neurological Complaints",
  },
  neurasthenia: {
    urdu: "اعصابی کمزوری",
    transliteration: "asabi kamzori",
    category: "Neurological Complaints",
  },
  "skin allergy": {
    urdu: "جلدی الرجی",
    transliteration: "jildi allergy",
    category: "Allergy and Itching",
  },
  "nasal polyp": {
    urdu: "ناک کا گوشت بڑھنا / مسہ",
    transliteration: "naak ka gosht barhna",
    category: "ENT Complaints",
  },
  beer: {
    urdu: "شراب (بیئر) کی لت یا بد اثرات",
    aliases: "الکحل کی عادت",
    transliteration: "sharab ki lat",
    category: "Mental and Emotional Symptoms",
  },
  tobacco: {
    urdu: "تمباکو نوشی کی لت یا مضر اثرات",
    aliases: "سگریٹ و تمباکو کی عادت",
    transliteration: "tambaku noshi",
    category: "Mental and Emotional Symptoms",
  },
  "alcohol medication": {
    urdu: "شراب اور نشہ آور ادویات کے مضر اثرات",
    aliases: "نشے کی عادت",
    transliteration: "sharab aur adwiyat ke asrat",
    category: "Mental and Emotional Symptoms",
  },
  "marasmus with legs thin": {
    urdu: "بچوں کا سوکھا پن (ٹانگوں کا انتہائی پتلا ہو جانا)",
    aliases: "سوکھا پن",
    transliteration: "sookha pan",
    category: "Children's Complaints",
  },
  "marasmus neck very thin": {
    urdu: "بچوں کا سوکھا پن (گردن کا انتہائی پتلا ہو جانا)",
    aliases: "سوکھا پن",
    transliteration: "sookha pan",
    category: "Children's Complaints",
  },
  "marasmus bones very weak": {
    urdu: "بچوں کا سوکھا پن (ہڈیوں کا انتہائی کمزور ہونا)",
    aliases: "ہڈیوں کی کمزوری و سوکھا پن",
    transliteration: "sookha pan",
    category: "Children's Complaints",
  },
  "marasmus glands enlarged": {
    urdu: "بچوں کا سوکھا پن (غدود کا بڑھ جانا)",
    aliases: "سوکھا پن اور غدود کی سوجن",
    transliteration: "sookha pan",
    category: "Children's Complaints",
  },
  "frequent urge to urinate with pain": {
    urdu: "درد کے ساتھ بار بار پیشاب کی حاجت",
    aliases: "بار بار پیشاب آنا",
    transliteration: "bar bar peshab",
    category: "Urinary Complaints",
  },
  "frequent urge to urinate in newly married": {
    urdu: "نوبیاہتا خواتین میں بار بار پیشاب کی حاجت",
    transliteration: "bar bar peshab",
    category: "Urinary Complaints",
  },
  "legs feel very heavy and aching": {
    urdu: "ٹانگوں میں شدید بھاری پن اور درد",
    transliteration: "tangon mein bhari pan aur dard",
    category: "Musculoskeletal Complaints",
  },
  "to check infections and complications after delivery": {
    urdu: "زچگی کے بعد انفیکشن اور پیچیدگیوں سے بچاؤ",
    transliteration: "zachgi ke baad infection",
    category: "Female Health Complaints",
  },
  "breast sore and hard with fever": {
    urdu: "بخار کے ساتھ چھاتی میں درد اور سختی",
    aliases: "ورمِ پستان",
    transliteration: "chhati mein dard aur sakhti",
    category: "Female Health Complaints",
  },
  "to ensure union of bones quickly": {
    urdu: "ٹوٹے ہوئے ہڈیوں کے جلد جڑنے میں مدد",
    transliteration: "haddi jorna",
    category: "Musculoskeletal Complaints",
  },
  "loose stools due to ice cream fruits etc": {
    urdu: "آئس کریم یا پھل وغیرہ کھانے سے پتلے دست",
    transliteration: "patlay dast",
    category: "Constipation and Diarrhea",
  },
  "swollen burning sensation": {
    urdu: "سوجن اور جلن کا احساس",
    transliteration: "soojan aur jalan",
    category: "Cough and Throat",
  },
  "stretching pain post surgery": {
    urdu: "آپریشن کے بعد کھنچاؤ کا درد",
    transliteration: "operation ke baad dard",
    category: "General Symptoms",
  },
  "gas in abdomen post surgery": {
    urdu: "آپریشن کے بعد پیٹ میں گیس",
    transliteration: "operation ke baad gas",
    category: "Gastrointestinal Complaints",
  },
  "hiccough post surgery": {
    urdu: "آپریشن کے بعد ہچکی آنا",
    transliteration: "operation ke baad hichki",
    category: "Gastrointestinal Complaints",
  },
  "hiccup post surgery": {
    urdu: "آپریشن کے بعد ہچکی آنا",
    transliteration: "operation ke baad hichki",
    category: "Gastrointestinal Complaints",
  },
  "pains post eye surgery": {
    urdu: "آنکھ کے آپریشن کے بعد درد",
    transliteration: "aankh ke operation ke baad dard",
    category: "Eye Complaints",
  },
  "sudden high fever with bursting headache": {
    urdu: "شدید پھٹنے والے سر درد کے ساتھ اچانک تیز بخار",
    transliteration: "achanak tez bukhar",
    category: "Fever and Temperature",
  },
  "sudden high fever due to dry cold wind": {
    urdu: "خشک سرد ہوا لگنے سے اچانک تیز بخار",
    transliteration: "sard hawa se bukhar",
    category: "Fever and Temperature",
  },
  "continued fever with throat affection": {
    urdu: "گلے کی تکلیف کے ساتھ مسلسل بخار",
    transliteration: "musalsal bukhar aur gala",
    category: "Fever and Temperature",
  },
  "pains": {
    urdu: "جسم کے مختلف حصوں میں درد",
    transliteration: "dard",
    category: "General Symptoms",
  },
};

const AMBIGUOUS_STANDALONE_TERMS = new Set([
  "affections",
  "troubles",
  "disorders",
  "conditions",
  "complaints",
  "discharge",
  "growth",
  "spots",
  "failing",
  "attacks",
  "secretions",
  "constitutional",
  "diathesis",
  "dyscrasia",
]);

interface BodyPartInfo {
  urdu: string;
  gender: "m" | "f";
  category: string;
}

const ANATOMY_MAP: Record<string, BodyPartInfo> = {
  head: { urdu: "سر", gender: "m", category: "Headache and Migraine" },
  scalp: { urdu: "کھوپڑی / سر کی جلد", gender: "f", category: "Skin Complaints" },
  face: { urdu: "چہرے", gender: "m", category: "Skin Complaints" },
  eye: { urdu: "آنکھ", gender: "f", category: "Eye Complaints" },
  eyes: { urdu: "آنکھوں", gender: "f", category: "Eye Complaints" },
  ear: { urdu: "کان", gender: "m", category: "ENT Complaints" },
  ears: { urdu: "کانوں", gender: "m", category: "ENT Complaints" },
  nose: { urdu: "ناک", gender: "f", category: "ENT Complaints" },
  throat: { urdu: "گلے", gender: "m", category: "Cough and Throat" },
  tooth: { urdu: "دانت", gender: "m", category: "ENT Complaints" },
  teeth: { urdu: "دانتوں", gender: "m", category: "ENT Complaints" },
  gum: { urdu: "مسوڑھے", gender: "m", category: "ENT Complaints" },
  gums: { urdu: "مسوڑھوں", gender: "m", category: "ENT Complaints" },
  tongue: { urdu: "زبان", gender: "f", category: "ENT Complaints" },
  mouth: { urdu: "منہ", gender: "m", category: "ENT Complaints" },
  neck: { urdu: "گردن", gender: "f", category: "Musculoskeletal Complaints" },
  shoulder: { urdu: "کندھے", gender: "m", category: "Joint and Back Pain" },
  shoulders: { urdu: "کندھوں", gender: "m", category: "Joint and Back Pain" },
  chest: { urdu: "سینے", gender: "m", category: "Respiratory Complaints" },
  breast: { urdu: "چھاتی", gender: "f", category: "Female Health Complaints" },
  heart: { urdu: "دل", gender: "m", category: "Cardiovascular Complaints" },
  stomach: { urdu: "معدے", gender: "m", category: "Gastrointestinal Complaints" },
  abdomen: { urdu: "پیٹ", gender: "m", category: "Abdominal Pain" },
  liver: { urdu: "جگر", gender: "m", category: "Gastrointestinal Complaints" },
  spleen: { urdu: "تلی", gender: "f", category: "Gastrointestinal Complaints" },
  kidney: { urdu: "گردے", gender: "m", category: "Urinary Complaints" },
  kidneys: { urdu: "گردوں", gender: "m", category: "Urinary Complaints" },
  bladder: { urdu: "مثانے", gender: "m", category: "Urinary Complaints" },
  uterus: { urdu: "رحم", gender: "m", category: "Female Health Complaints" },
  ovary: { urdu: "بیضہ دانی", gender: "f", category: "Female Health Complaints" },
  back: { urdu: "کمر", gender: "f", category: "Joint and Back Pain" },
  spine: { urdu: "ریڑھ کی ہڈی", gender: "f", category: "Joint and Back Pain" },
  hip: { urdu: "کولہے", gender: "m", category: "Joint and Back Pain" },
  hips: { urdu: "کولہوں", gender: "m", category: "Joint and Back Pain" },
  knee: { urdu: "گھٹنے", gender: "m", category: "Joint and Back Pain" },
  knees: { urdu: "گھٹنوں", gender: "m", category: "Joint and Back Pain" },
  ankle: { urdu: "ٹخنے", gender: "m", category: "Joint and Back Pain" },
  heel: { urdu: "ایڑی", gender: "f", category: "Musculoskeletal Complaints" },
  heels: { urdu: "ایڑیوں", gender: "f", category: "Musculoskeletal Complaints" },
  foot: { urdu: "پاؤں", gender: "m", category: "Musculoskeletal Complaints" },
  feet: { urdu: "پیروں", gender: "m", category: "Musculoskeletal Complaints" },
  hand: { urdu: "ہاتھ", gender: "m", category: "Musculoskeletal Complaints" },
  hands: { urdu: "ہاتھوں", gender: "m", category: "Musculoskeletal Complaints" },
  arm: { urdu: "بازو", gender: "m", category: "Musculoskeletal Complaints" },
  leg: { urdu: "ٹانگ", gender: "f", category: "Musculoskeletal Complaints" },
  legs: { urdu: "ٹانگوں", gender: "f", category: "Musculoskeletal Complaints" },
  joint: { urdu: "جوڑ", gender: "m", category: "Joint and Back Pain" },
  joints: { urdu: "جوڑوں", gender: "m", category: "Joint and Back Pain" },
  muscle: { urdu: "پٹھے", gender: "m", category: "Musculoskeletal Complaints" },
  muscles: { urdu: "پٹھوں", gender: "m", category: "Musculoskeletal Complaints" },
  skin: { urdu: "جلد", gender: "f", category: "Skin Complaints" },
  rectum: { urdu: "مقعد", gender: "m", category: "Gastrointestinal Complaints" },
  pelvis: { urdu: "پیڑو", gender: "m", category: "Female Health Complaints" },
};

interface ConditionPattern {
  urduNoun: string;
  gender: "m" | "f";
  connector?: "in" | "from" | "of";
}

const CONDITION_PATTERNS: Record<string, ConditionPattern> = {
  pain: { urduNoun: "درد", gender: "m", connector: "of" },
  pains: { urduNoun: "درد", gender: "m", connector: "of" },
  ache: { urduNoun: "درد", gender: "m", connector: "of" },
  swelling: { urduNoun: "سوجن", gender: "f", connector: "of" },
  inflammation: { urduNoun: "سوزش", gender: "f", connector: "of" },
  burning: { urduNoun: "جلن", gender: "f", connector: "in" },
  itching: { urduNoun: "خارش", gender: "f", connector: "in" },
  bleeding: { urduNoun: "خون آنا", gender: "m", connector: "from" },
  weakness: { urduNoun: "کمزوری", gender: "f", connector: "of" },
  stiffness: { urduNoun: "اکڑاؤ / سختی", gender: "m", connector: "in" },
  numbness: { urduNoun: "سن ہونا", gender: "m", connector: "in" },
  cramps: { urduNoun: "اینٹھن / کھنچاؤ", gender: "m", connector: "in" },
  cramp: { urduNoun: "اینٹھن / کھنچاؤ", gender: "m", connector: "in" },
  infection: { urduNoun: "انفیکشن", gender: "m", connector: "of" },
  ulcer: { urduNoun: "زخم / چھالا", gender: "m", connector: "of" },
  ulcers: { urduNoun: "زخم / چھالے", gender: "m", connector: "of" },
  affections: { urduNoun: "امراض / تکالیف", gender: "m", connector: "of" },
  enlargement: { urduNoun: "بڑھ جانا", gender: "m", connector: "of" },
  discharge: { urduNoun: "رطوبت یا اخراج", gender: "m", connector: "from" },
};

const CAUSE_URDU_MAP: Record<string, string> = {
  acidity: "تیزابیت",
  menopause: "سنِ یاس",
  anemia: "خون کی کمی",
  dislocation: "ہڈی اپنی جگہ سے اترنے",
  cold: "سردی",
  heat: "گرمی",
  sun: "دھوپ",
  injury: "چوٹ",
  stress: "ذہنی دباؤ",
  overeating: "زیادہ کھانے",
  pregnancy: "حمل",
};

const CLINICAL_WORD_LEXICON: Record<string, string> = {
  acute: "شدید",
  chronic: "دائمی / پرانا",
  sudden: "اچانک",
  severe: "شدید",
  mild: "ہلکا",
  painful: "دردناک",
  painless: "بغیر درد کے",
  burning: "جلن والا",
  throbbing: "ٹیسیں مارنے والا",
  stitching: "چبھن والا",
  cutting: "کاٹنے والا",
  tearing: "پھاڑنے والا",
  numb: "سن",
  swollen: "سوجا ہوا",
  dry: "خشک",
  wet: "تر / نم",
  fever: "بخار",
  pain: "درد",
  cough: "کھانسی",
  pus: "پیپ",
  blood: "خون",
  bleeding: "خون آنا",
  discharge: "اخراج / بہاؤ",
  ulcer: "زخم / چھالا",
  ulcers: "زخم / چھالے",
  swelling: "سوجن",
  inflammation: "سوزش",
  itching: "خارش",
  weakness: "کمزوری",
  spasm: "تشنج / اینٹھن",
  spasms: "تشنج / اینٹھن",
  retention: "رکاوٹ / بندش",
  suppression: "دب جانا / بند ہو جانا",
  habit: "عادت",
  post: "بعد از",
  surgery: "آپریشن",
  delivery: "زچگی",
  children: "بچوں",
  child: "بچہ",
  night: "رات",
  morning: "صبح",
  evening: "شام",
  left: "بائیں جانب",
  right: "دائیں جانب",
  upper: "اوپری",
  lower: "نچلے",
  excess: "زیادتی",
  scanty: "کمی",
  profuse: "کثرت",
  frequent: "بار بار",
  irregular: "بے قاعدہ",
  sensation: "احساس",
  vertigo: "چکر",
  nausea: "متلی",
  vomiting: "قے",
  diarrhea: "اسہال",
  constipation: "قبض",
  asthma: "دمہ",
  colic: "مروڑ",
  stone: "پتھری",
  gland: "غدود",
  glands: "غدود",
  enlarged: "بڑھا ہوا",
  skin: "جلد",
  throat: "گلا",
  chest: "سینہ",
  stomach: "معدہ",
  abdomen: "پیٹ",
  liver: "جگر",
  kidney: "گردہ",
  ear: "کان",
  eye: "آنکھ",
  eyes: "آنکھیں",
  nose: "ناک",
  mouth: "منہ",
  back: "کمر",
  joint: "جوڑ",
  joints: "جوڑوں",
  urine: "پیشاب",
  urination: "پیشاب",
  menses: "ماہواری",
  menstrual: "ماہواری",
  nerve: "اعصاب",
  nerves: "اعصاب",
  nervous: "اعصابی",
  syndrome: "علامات کا مجموعہ",
  disease: "مرض",
  disorder: "خرابی / عارضہ",
  affection: "تکلیف / مرض",
  affections: "امراض / تکالیف",
  lesion: "زخم / خرابی",
  catarrh: "نزلہ و رطوبت",
  congestion: "خون کا اجتماع / بندش",
  prostration: "شدید نقاہت",
  trembling: "کپکپاہٹ",
  tremor: "لرزش / کپکپاہٹ",
  palpitation: "دل کی دھڑکن تیز ہونا",
  breathlessness: "سانس پھولنا",
  anemia: "خون کی کمی",
  tension: "تناؤ / دباؤ",
  prolonged: "طویل",
  progressive: "بتدریج بڑھنے والی",
  pernicious: "شدید / مہلک",
  excitement: "ہیجان",
  sexual: "جنسی",
  brain: "دماغی / ذہنی",
  fag: "تھکاوٹ",
  after: "کے بعد",
  before: "سے پہلے",
  during: "کے دوران",
  with: "کے ساتھ",
  without: "بغیر",
  and: "اور",
  general: "عمومی",
  symptoms: "علامات",
  over: "زیادہ",
  overeating: "زیادہ کھانا",
  eating: "کھانا",
  food: "کھانا",
  due: "وجہ سے",
  sedentary: "سست / بیٹھے رہنے کی",
  habits: "عادات",
  stools: "پاخانہ",
  stool: "پاخانہ",
  hard: "سخت",
  constipated: "قبض",
  desire: "خواہش",
  lie: "لیٹنا",
  quietly: "خاموشی سے",
  lies: "پڑا رہنا",
  heavy: "بھاری",
  heaviness: "بھاری پن",
  pressure: "دباؤ",
  shooting: "تیز ٹیس والا",
  radiating: "پھیلنے والا",
  violent: "شدید",
  spasmodic: "اینٹھن والا",
  hysterical: "ہسٹریائی",
  colicky: "مروڑ جیسا",
  soreness: "دکھن / سوجن",
  clean: "صاف",
  coated: "تہہ دار",
  tongue: "زبان",
  flatus: "ریاح / گیس",
  discharging: "خارج ہونا",
  fatty: "چکنائی والی",
  rich: "ثقیل",
  warm: "گرم",
  cold: "ٹھنڈا",
  motion: "حرکت",
  rest: "آرام",
  region: "حصہ",
  umbilical: "ناف کے گرد",
  pelvis: "ناف کے نچلے حصے",
  portion: "حصہ",
  front: "اگلا",
};

function formatUrduAnatomyCondition(part: BodyPartInfo, cond: ConditionPattern): string {
  if (cond.connector === "from") return `${part.urdu} سے ${cond.urduNoun}`;
  if (cond.connector === "in") return `${part.urdu} میں ${cond.urduNoun}`;
  const possessive = cond.urduNoun.includes("امراض")
    ? "کے"
    : cond.gender === "f"
    ? "کی"
    : "کا";
  return `${part.urdu} ${possessive} ${cond.urduNoun}`;
}

// Only compose a sentence when every source clause is accounted for.
function translateModalitySentence(source: string): string | null {
  const parts = source.trim().replace(/[.]$/, "").split(/[,;]\s*/);
  if (parts.length < 2) return null;
  const locations: Record<string, string> = {
    "pain above left eye": "بائیں آنکھ کے اوپر درد",
    "pain above right eye": "دائیں آنکھ کے اوپر درد",
    "pain in left temple": "بائیں کنپٹی میں درد",
    "pain in right temple": "دائیں کنپٹی میں درد",
  };
  const factors: Record<string, string> = {
    "after eating": "کھانے کے بعد", "at night": "رات کو", "in the morning": "صبح",
    "with pressure": "دباؤ ڈالنے سے", "with motion": "حرکت کرنے سے",
    "on motion": "حرکت کرنے سے", "with rest": "آرام کرنے سے",
  };
  const name = normalizeMedicalEnglish(parts[0]);
  const first = locations[name] || VERIFIED_URDU_MAP[name]?.urdu;
  if (!first) return null;
  const clauses = [first];
  for (const part of parts.slice(1)) {
    const direction = normalizeMedicalEnglish(part).match(/^(better|worse) (.+)$/);
    if (!direction || !factors[direction[2]]) return null;
    clauses.push(factors[direction[2]] + (direction[1] === "better" ? " آرام آتا ہے" : " تکلیف بڑھ جاتی ہے"));
  }
  return clauses.join("، ") + "۔";
}

function composeClinicalUrdu(normEng: string): {
  urdu: string;
  category?: string;
  confidence: number;
} | null {
  // 1. "<condition> due to <cause>" or "<condition>, due to <cause>"
  const dueMatch = normEng.match(/^(.+?)\s+due\s+to\s+(.+)$/);
  if (dueMatch) {
    const condNorm = dueMatch[1].trim();
    const causeNorm = dueMatch[2].trim();
    const condDirect = VERIFIED_URDU_MAP[condNorm];
    const condComposed = condDirect ? null : composeClinicalUrdu(condNorm);
    const condUrdu = condDirect?.urdu || condComposed?.urdu;
    const causeUrdu =
      CAUSE_URDU_MAP[causeNorm] ||
      VERIFIED_URDU_MAP[causeNorm]?.urdu ||
      CLINICAL_WORD_LEXICON[causeNorm];
    if (condUrdu && causeUrdu) {
      return {
        urdu: `${condUrdu} (${causeUrdu} کی وجہ سے)`,
        category: condDirect?.category || condComposed?.category,
        confidence: 0.91,
      };
    }
  }

  // 2. "<condition> with <feature>" (supports compound features like "palpitation and breathlessness")
  const withMatch = normEng.match(/^(.+?)\s+with\s+(.+)$/);
  if (withMatch) {
    const left = withMatch[1].trim();
    const right = withMatch[2].trim();
    const leftUrdu =
      VERIFIED_URDU_MAP[left]?.urdu ||
      CLINICAL_WORD_LEXICON[left] ||
      composeClinicalUrdu(left)?.urdu;
    const translateRightPart = (part: string): string | undefined =>
      VERIFIED_URDU_MAP[part]?.urdu ||
      CLINICAL_WORD_LEXICON[part] ||
      composeClinicalUrdu(part)?.urdu;
    let rightUrdu = translateRightPart(right);
    if (!rightUrdu && /\s+and\s+/.test(right)) {
      const subParts = right.split(/\s+and\s+/).map((p) => p.trim()).filter(Boolean);
      const translatedSubs = subParts.map(translateRightPart);
      if (translatedSubs.every(Boolean)) {
        rightUrdu = translatedSubs.join(" اور ");
      }
    }
    if (leftUrdu && rightUrdu) {
      return {
        urdu: `${leftUrdu}، ${rightUrdu} کے ساتھ`,
        category: VERIFIED_URDU_MAP[left]?.category,
        confidence: 0.89,
      };
    }
  }

  // 2b. "<condition> after <trigger>"
  const afterMatch = normEng.match(/^(.+?)\s+after\s+(.+)$/);
  if (afterMatch) {
    const left = afterMatch[1].trim();
    const right = afterMatch[2].trim();
    const leftUrdu =
      VERIFIED_URDU_MAP[left]?.urdu ||
      CLINICAL_WORD_LEXICON[left] ||
      composeClinicalUrdu(left)?.urdu;
    const rightTokens = right.split(/\s+/).filter(Boolean);
    const rightPhrase =
      VERIFIED_URDU_MAP[right]?.urdu ||
      CAUSE_URDU_MAP[right] ||
      (rightTokens.length > 0 && rightTokens.every((t) => CLINICAL_WORD_LEXICON[t])
        ? rightTokens.map((t) => CLINICAL_WORD_LEXICON[t]).join(" ")
        : undefined);
    if (leftUrdu && rightPhrase) {
      return {
        urdu: `${rightPhrase} کے بعد ${leftUrdu}`,
        category: VERIFIED_URDU_MAP[left]?.category,
        confidence: 0.88,
      };
    }
  }

  // 2c. Semicolon or colon-separated clinical clauses ("<clause1>; <clause2>" or "<clause1>: <clause2>")
  if (normEng.includes(";") || normEng.includes(":")) {
    const clauses = normEng.split(/[;:]/).map((c) => c.trim()).filter(Boolean);
    if (clauses.length >= 2) {
      const translatedClauses = clauses.map((c) => {
        const direct = VERIFIED_URDU_MAP[c]?.urdu || composeClinicalUrdu(c)?.urdu;
        if (direct) return direct;
        const fallback = buildDescriptiveUrduFallback(c);
        return fallback.urdu && !fallback.urdu.includes("تصدیق درکار") ? fallback.urdu : null;
      });
      if (translatedClauses.every(Boolean)) {
        return {
          urdu: translatedClauses.join("؛ "),
          confidence: 0.85,
        };
      }
    }
  }

  // 3. "<condition> in/of/from <part>"
  const prepMatch = normEng.match(/^([a-z]+)\s+(?:in|of|from|on)\s+(?:the\s+)?([a-z]+)$/);
  if (prepMatch) {
    const [, condKey, partKey] = prepMatch;
    const part = ANATOMY_MAP[partKey];
    const cond = CONDITION_PATTERNS[condKey];
    if (part && cond) {
      return {
        urdu: formatUrduAnatomyCondition(part, cond),
        category: part.category,
        confidence: 0.91,
      };
    }
  }

  // 4. "<part> <condition>"
  const pairMatch = normEng.match(/^([a-z]+)\s+([a-z]+)$/);
  if (pairMatch) {
    const [, partKey, condKey] = pairMatch;
    const part = ANATOMY_MAP[partKey];
    const cond = CONDITION_PATTERNS[condKey];
    if (part && cond) {
      return {
        urdu: formatUrduAnatomyCondition(part, cond),
        category: part.category,
        confidence: 0.9,
      };
    }
  }

  // 5. "acute/chronic <base>"
  const adjMatch = normEng.match(/^(acute|chronic|severe|mild)\s+(.+)$/);
  if (adjMatch) {
    const [, adj, base] = adjMatch;
    const baseUrdu =
      VERIFIED_URDU_MAP[base]?.urdu || composeClinicalUrdu(base)?.urdu;
    const adjUrdu = CLINICAL_WORD_LEXICON[adj];
    if (baseUrdu && adjUrdu) {
      return {
        urdu: `${adjUrdu} ${baseUrdu}`,
        category: VERIFIED_URDU_MAP[base]?.category,
        confidence: 0.88,
      };
    }
  }

  return null;
}

/**
 * Generates a clinically sensible descriptive Urdu translation when neither the
 * verified dictionary, structured composer, nor external AI returned a hit.
 * Never returns empty text or English copy.
 */
function buildDescriptiveUrduFallback(englishName: string): {
  urdu: string;
  confidence: number;
} {
  const tokens = normalizeMedicalEnglish(englishName).split(" ").filter(Boolean);
  const mappedTokens: string[] = [];
  let matchedCount = 0;

  for (const tok of tokens) {
    if (VERIFIED_URDU_MAP[tok]?.urdu) {
      mappedTokens.push(VERIFIED_URDU_MAP[tok].urdu);
      matchedCount++;
    } else if (ANATOMY_MAP[tok]?.urdu) {
      mappedTokens.push(ANATOMY_MAP[tok].urdu);
      matchedCount++;
    } else if (CONDITION_PATTERNS[tok]?.urduNoun) {
      mappedTokens.push(CONDITION_PATTERNS[tok].urduNoun);
      matchedCount++;
    } else if (CLINICAL_WORD_LEXICON[tok]) {
      mappedTokens.push(CLINICAL_WORD_LEXICON[tok]);
      matchedCount++;
    }
  }

  if (mappedTokens.length > 0 && matchedCount === tokens.length) {
    return {
      urdu: mappedTokens.join(" "),
      confidence: 0.84,
    };
  }

  if (mappedTokens.length > 0) {
    return {
      urdu: mappedTokens.join(" — "),
      confidence: 0.72,
    };
  }

  return {
    urdu: "طبی علامت یا شکایت (مقامی سیاق و سباق کی تصدیق درکار)",
    confidence: 0.55,
  };
}

/**
 * Synchronous deterministic translation used across discovery & repair.
 * Guarantees a non-empty, validated Urdu script translation for every clinical term.
 */
export function translateClinicalTermToUrdu(params: {
  englishName: string;
  rawCategory?: string | null;
  contextText?: string | null;
  sourceName?: string | null;
  pageNumber?: number | null;
  existingUrduName?: string | null;
  existingTranslationStatus?: string | null;
  isManuallyEdited?: boolean;
  isManuallyVerified?: boolean;
}): UrduTranslationResult {
  // Never overwrite manually edited or manually verified Urdu translations
  if (
    params.existingUrduName?.trim() &&
    (params.isManuallyEdited ||
      params.isManuallyVerified ||
      params.existingTranslationStatus === "EDITED" ||
      params.existingTranslationStatus === "APPROVED") &&
    validateUrduTranslation(params.existingUrduName, params.englishName).valid
  ) {
    return {
      urduName: params.existingUrduName.trim(),
      urduAliases: null,
      transliteration: null,
      translationSource:
        params.isManuallyEdited || params.existingTranslationStatus === "EDITED"
          ? "MANUALLY_EDITED"
          : "SOURCE_PROVIDED",
      translationMethod: "manual",
      translationConfidence: 1.0,
      translationStatus:
        params.isManuallyEdited || params.existingTranslationStatus === "EDITED"
          ? "EDITED"
          : "APPROVED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  const norm = normalizeMedicalEnglish(params.englishName);

  // Ambiguous standalone term: still provide a provisional Urdu translation, transparently flagged!
  if (!norm || AMBIGUOUS_STANDALONE_TERMS.has(norm)) {
    const provisional =
      CLINICAL_WORD_LEXICON[norm] || "عمومی طبی تکلیف یا عارضہ (وضاحت درکار)";
    return {
      urduName: provisional,
      urduAliases: null,
      transliteration: null,
      translationSource: "AMBIGUOUS",
      translationMethod: "composer",
      translationConfidence: 0.45,
      translationStatus: "NEEDS_REVIEW",
      needsUrduReview: true,
      reviewReason: `Ambiguous clinical term "${params.englishName}" requires contextual verification.`,
    };
  }

  // Step 2: Direct Verified Pakistani Clinical Urdu Dictionary
  const direct = VERIFIED_URDU_MAP[norm];
  if (direct && validateUrduTranslation(direct.urdu, params.englishName).valid) {
    return {
      urduName: direct.urdu,
      urduAliases: direct.aliases || null,
      transliteration: direct.transliteration || null,
      suggestedCategory: direct.category,
      translationSource: "VERIFIED_DICTIONARY",
      translationMethod: "dictionary",
      translationConfidence: 0.98,
      translationStatus: "AUTO_GENERATED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  // Step 3: Structured Clinical Phrase Decomposer & Grammar Composer
  const sentence = translateModalitySentence(params.englishName);
  const composed = sentence ? { urdu: sentence, confidence: 0.98, category: undefined } : composeClinicalUrdu(norm);
  if (composed && validateUrduTranslation(composed.urdu, params.englishName).valid) {
    return {
      urduName: composed.urdu,
      urduAliases: null,
      transliteration: null,
      suggestedCategory: composed.category,
      translationSource: "CLINICAL_COMPOSER",
      translationMethod: "composer",
      translationConfidence: composed.confidence,
      translationStatus: "AUTO_GENERATED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  // Step 4: Descriptive Clinical Urdu Fallback (always valid Urdu script, never empty)
  const fallback = buildDescriptiveUrduFallback(params.englishName);
  return {
    urduName: fallback.urdu,
    urduAliases: null,
    transliteration: null,
    translationSource: "DESCRIPTIVE_FALLBACK",
    translationMethod: "composer",
    translationConfidence: fallback.confidence,
    translationStatus: "NEEDS_REVIEW",
    needsUrduReview: true,
    reviewReason: "Verify the full provisional translation against the source.",
  };
}

/**
 * Multi-step async translation agent that tries:
 * 1. Manual preservation & Verified Dictionary / Structured Composer (high confidence)
 * 2. Configured AI providers (primary + alternative model retry) when dictionary/composer is uncertain
 * 3. Validated descriptive Urdu fallback (never leaves Urdu empty)
 */
export async function translateClinicalTermToUrduAsync(params: {
  englishName: string;
  rawCategory?: string | null;
  contextText?: string | null;
  sourceName?: string | null;
  pageNumber?: number | null;
  existingUrduName?: string | null;
  existingTranslationStatus?: string | null;
  isManuallyEdited?: boolean;
  isManuallyVerified?: boolean;
}): Promise<UrduTranslationResult> {
  const base = translateClinicalTermToUrdu(params);

  // If already manually approved/edited OR high-confidence dictionary/composer match, return immediately
  if (
    (base.translationConfidence >= 0.88 && (!/[;,]|\b(?:without|worse|better|after|before)\b/i.test(params.englishName) || base.translationSource === "VERIFIED_DICTIONARY" || !!translateModalitySentence(params.englishName))) ||
    base.translationSource === "MANUALLY_EDITED" ||
    base.translationSource === "SOURCE_PROVIDED"
  ) {
    return base;
  }

  // Try configured AI providers (Gemini / OpenAI fallback)
  const configuredProviders: TranslationAIProvider[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) configuredProviders.push(geminiBookProvider);
  if (process.env.OPENAI_API_KEY?.trim()) configuredProviders.push(bookProvider);
  const providers = customTestProviders ?? configuredProviders;
  const key = JSON.stringify([params.englishName.trim(), params.rawCategory, params.contextText, providers.map(p => p.name)]);
  const cached = bookTranslationCache.get(key);
  if (cached) return { ...cached };
  for (const provider of providers) {
    try {
      const aiRes = await provider.translate({
        englishName: params.englishName,
        contextText: params.contextText,
        sourceName: params.sourceName,
        pageNumber: params.pageNumber,
        category: params.rawCategory,
      });
      if (aiRes && !/[A-Za-z]/.test(aiRes.urduName) && preservesSentenceDetails(aiRes.urduName, params.englishName) && validateUrduTranslation(aiRes.urduName, params.englishName).valid) {
        const conf = Math.min(0.95, Math.max(0.75, aiRes.confidence ?? 0.88));
        const result: UrduTranslationResult = {
          urduName: aiRes.urduName.trim(),
          urduAliases: aiRes.urduAliases?.trim() || null,
          transliteration: null,
          suggestedCategory: base.suggestedCategory,
          translationSource: "AI_GENERATED",
          translationMethod: "ai",
          translationConfidence: conf,
          translationStatus: conf < 0.85 ? "NEEDS_REVIEW" : "AUTO_GENERATED",
          needsUrduReview: conf < 0.85,
          reviewReason: null,
        };
        if (!result.needsUrduReview) {
          if (bookTranslationCache.size >= 1024) bookTranslationCache.delete(bookTranslationCache.keys().next().value!);
          bookTranslationCache.set(key, result);
        }
        return { ...result };
      }
    } catch {
      // Provider failed -> automatically retry with next alternative provider or fallback
      continue;
    }
  }

  return base;
}
