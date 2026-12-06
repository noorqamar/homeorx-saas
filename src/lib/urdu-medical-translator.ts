/**
 * Expert-Level Pakistani Clinical Urdu Translation Service
 *
 * Shared across Chief Complaints Discovery and future Clinical Symptoms Discovery.
 * - Uses natural, medically accurate Pakistani clinical Urdu (never Hindi script/terms).
 * - Avoids unnatural word-for-word translations.
 * - Tracks translation provenance, confidence score, and review status.
 * - Flags genuinely ambiguous or unverified terms for manual Urdu review rather than inventing.
 */

export type TranslationSource =
  | "VERIFIED_DICTIONARY"
  | "CLINICAL_COMPOSER"
  | "SOURCE_PROVIDED"
  | "MANUALLY_EDITED"
  | "AMBIGUOUS";

export type TranslationStatus =
  | "AUTO_GENERATED"
  | "NEEDS_REVIEW"
  | "APPROVED"
  | "EDITED";

export interface UrduTranslationResult {
  urduName: string | null;
  urduAliases: string | null;
  transliteration: string | null;
  suggestedCategory?: string;
  translationSource: TranslationSource;
  translationConfidence: number;
  translationStatus: TranslationStatus;
  needsUrduReview: boolean;
  reviewReason: string | null;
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
    .replace(/[\u064B-\u065F\u0670]/g, "") // strip Arabic/Urdu diacritics including tashdeed/zabar/zer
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
 * Covers standard clinical complaints, repertory headings, and Quick Prescriber conditions.
 */
const VERIFIED_URDU_MAP: Record<string, DictionaryEntry> = {
  // Stage 3 explicit clinical examples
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

  // Core clinical complaints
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
  shortness: {
    urdu: "سانس کی تنگی",
    transliteration: "sans ki tangi",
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
  tonsillitis: {
    urdu: "ٹانسلز / گلے کے غدود کی سوجن",
    aliases: "لوزتین کی سوزش",
    transliteration: "tonsils ki soojan",
    category: "Cough and Throat",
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
  "abdominal pain": {
    urdu: "پیٹ درد",
    aliases: "دردِ شکم, پیٹ میں درد",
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
  "back pain": {
    urdu: "کمر درد",
    aliases: "پشت کا درد, کمر میں درد",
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
  pruritus: {
    urdu: "خارش",
    transliteration: "kharish",
    category: "Allergy and Itching",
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
  "frequent urination": {
    urdu: "کثرتِ بول / بار بار پیشاب آنا",
    transliteration: "bar bar peshab",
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
  "memory weakness": {
    urdu: "یادداشت کی کمزوری",
    transliteration: "yaddasht ki kamzori",
    category: "Mental and Emotional Symptoms",
  },
};

/**
 * Terms that are inherently ambiguous without specific anatomical or clinical context.
 * These are flagged for manual Urdu review rather than blindly translated.
 */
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
  "pains",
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
};

function composeClinicalUrdu(normEng: string): {
  urdu: string;
  category: string;
} | null {
  // Pattern 1: "<condition> in/of/from <part>" e.g. "pain in heel", "swelling of knee", "bleeding from gums"
  const prepMatch = normEng.match(/^([a-z]+)\s+(?:in|of|from|on)\s+(?:the\s+)?([a-z]+)$/);
  if (prepMatch) {
    const [, condKey, partKey] = prepMatch;
    const part = ANATOMY_MAP[partKey];
    const cond = CONDITION_PATTERNS[condKey];
    if (part && cond) {
      return {
        urdu: formatUrduAnatomyCondition(part, cond),
        category: part.category,
      };
    }
  }

  // Pattern 2: "<part> <condition>" e.g. "heel pain", "knee swelling", "throat inflammation"
  const pairMatch = normEng.match(/^([a-z]+)\s+([a-z]+)$/);
  if (pairMatch) {
    const [, partKey, condKey] = pairMatch;
    const part = ANATOMY_MAP[partKey];
    const cond = CONDITION_PATTERNS[condKey];
    if (part && cond) {
      return {
        urdu: formatUrduAnatomyCondition(part, cond),
        category: part.category,
      };
    }
  }

  return null;
}

function formatUrduAnatomyCondition(part: BodyPartInfo, cond: ConditionPattern): string {
  if (cond.connector === "from") {
    return `${part.urdu} سے ${cond.urduNoun}`;
  }
  if (cond.connector === "in") {
    return `${part.urdu} میں ${cond.urduNoun}`;
  }
  // Possessive connector کا / کی / کے based on Urdu noun gender & plurality
  const possessive = cond.urduNoun.includes("امراض")
    ? "کے"
    : cond.gender === "f"
    ? "کی"
    : "کا";
  return `${part.urdu} ${possessive} ${cond.urduNoun}`;
}

export function translateClinicalTermToUrdu(params: {
  englishName: string;
  rawCategory?: string | null;
  contextText?: string | null;
  existingUrduName?: string | null;
  existingTranslationStatus?: string | null;
}): UrduTranslationResult {
  // Never overwrite manually edited or already-approved Urdu translations
  if (
    params.existingUrduName?.trim() &&
    (params.existingTranslationStatus === "EDITED" ||
      params.existingTranslationStatus === "APPROVED")
  ) {
    return {
      urduName: params.existingUrduName.trim(),
      urduAliases: null,
      transliteration: null,
      translationSource:
        params.existingTranslationStatus === "EDITED"
          ? "MANUALLY_EDITED"
          : "SOURCE_PROVIDED",
      translationConfidence: 1.0,
      translationStatus:
        params.existingTranslationStatus === "EDITED" ? "EDITED" : "APPROVED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  const norm = normalizeMedicalEnglish(params.englishName);

  // 1. Ambiguous standalone check before dictionary/composer
  if (!norm || AMBIGUOUS_STANDALONE_TERMS.has(norm)) {
    return {
      urduName: null,
      urduAliases: null,
      transliteration: null,
      translationSource: "AMBIGUOUS",
      translationConfidence: 0.35,
      translationStatus: "NEEDS_REVIEW",
      needsUrduReview: true,
      reviewReason: `Ambiguous clinical term "${params.englishName}" requires manual Urdu translation review.`,
    };
  }

  // 2. Direct Verified Clinical Urdu Dictionary
  const direct = VERIFIED_URDU_MAP[norm];
  if (direct) {
    return {
      urduName: direct.urdu,
      urduAliases: direct.aliases || null,
      transliteration: direct.transliteration || null,
      suggestedCategory: direct.category,
      translationSource: "VERIFIED_DICTIONARY",
      translationConfidence: 0.98,
      translationStatus: "AUTO_GENERATED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  // 3. Structured Clinical Urdu Pattern Composer (e.g., "Heel Pain", "Swelling of Knee")
  const composed = composeClinicalUrdu(norm);
  if (composed) {
    return {
      urduName: composed.urdu,
      urduAliases: null,
      transliteration: null,
      suggestedCategory: composed.category,
      translationSource: "CLINICAL_COMPOSER",
      translationConfidence: 0.9,
      translationStatus: "AUTO_GENERATED",
      needsUrduReview: false,
      reviewReason: null,
    };
  }

  // 4. Unverified or specialized clinical term -> flag for Urdu review instead of inventing
  return {
    urduName: null,
    urduAliases: null,
    transliteration: null,
    translationSource: "AMBIGUOUS",
    translationConfidence: 0.4,
    translationStatus: "NEEDS_REVIEW",
    needsUrduReview: true,
    reviewReason: `No verified Pakistani Urdu translation available for "${params.englishName}". Please verify Urdu translation.`,
  };
}
