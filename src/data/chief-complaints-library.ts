import { buildScopeKey } from "@/data/clinical-master-libraries";

export interface ChiefComplaintSeedEntry {
  name: string;
  urduName: string;
  category: string;
  synonyms: string;
  description?: string;
  language: "bilingual" | "en" | "ur";
  displayOrder: number;
}

export const CHIEF_COMPLAINT_CATEGORIES = [
  "General Symptoms",
  "Fever and Temperature",
  "Headache and Migraine",
  "Respiratory Complaints",
  "Cough and Throat",
  "Gastrointestinal Complaints",
  "Nausea and Vomiting",
  "Abdominal Pain",
  "Constipation and Diarrhea",
  "Urinary Complaints",
  "Musculoskeletal Complaints",
  "Joint and Back Pain",
  "Skin Complaints",
  "Allergy and Itching",
  "Sleep Disorders",
  "Mental and Emotional Symptoms",
  "Female Health Complaints",
  "Children's Complaints",
  "ENT Complaints",
  "Eye Complaints",
  "Cardiovascular Complaints",
  "Neurological Complaints",
] as const;

type RawComplaint = {
  name: string;
  urduName: string;
  synonyms: string;
  description?: string;
};

function buildEntries(
  groups: ReadonlyArray<{ category: string; items: ReadonlyArray<RawComplaint> }>
): ChiefComplaintSeedEntry[] {
  const out: ChiefComplaintSeedEntry[] = [];
  let order = 1;
  for (const group of groups) {
    for (const item of group.items) {
      out.push({
        name: item.name,
        urduName: item.urduName,
        category: group.category,
        synonyms: item.synonyms,
        description: item.description,
        language: "bilingual",
        displayOrder: order++,
      });
    }
  }
  return out;
}

export { buildScopeKey };

export const INITIAL_CHIEF_COMPLAINTS: ChiefComplaintSeedEntry[] = buildEntries([
  {
    category: "General Symptoms",
    items: [
      { name: "Fatigue", urduName: "تھکاوٹ", synonyms: "tiredness, exhaustion, lethargy, malaise, تھکان" },
      { name: "Weakness", urduName: "کمزوری", synonyms: "debility, prostration, loss of strength, نقاہت" },
      { name: "Loss of Appetite", urduName: "بھوک کی کمی", synonyms: "anorexia, poor appetite, بھوک نہ لگنا" },
      { name: "Weight Loss", urduName: "وزن میں کمی", synonyms: "emaciation, unexplained weight loss" },
      { name: "Excessive Sweating", urduName: "زیادہ پسینہ آنا", synonyms: "perspiration, diaphoresis, night sweats" },
    ],
  },
  {
    category: "Fever and Temperature",
    items: [
      { name: "Fever", urduName: "بخار", synonyms: "pyrexia, high temperature, febrile, حرارت" },
      { name: "Chills", urduName: "سردی لگنا / کپکپی", synonyms: "rigors, shivering, coldness, کپکپاہٹ" },
      { name: "Intermittent Fever", urduName: "باری کا بخار", synonyms: "periodic fever, malaria-like fever" },
      { name: "Low-Grade Fever", urduName: "ہلکا بخار", synonyms: "evening rise of temperature, persistent mild fever" },
    ],
  },
  {
    category: "Headache and Migraine",
    items: [
      { name: "Headache", urduName: "سر درد", synonyms: "cephalgia, head pain, throbbing head, دردِ سر" },
      { name: "Migraine", urduName: "آدھے سر کا درد", synonyms: "hemicrania, one-sided headache, photophobia, دردِ شقیقہ" },
      { name: "Vertigo", urduName: "چکر آنا", synonyms: "spinning sensation, giddiness, چکر" },
      { name: "Dizziness", urduName: "سر چکرانا", synonyms: "lightheadedness, faintness, غشی" },
    ],
  },
  {
    category: "Respiratory Complaints",
    items: [
      { name: "Breathlessness", urduName: "سانس پھولنا", synonyms: "dyspnea, shortness of breath, wheezing, دمہ, سانس کی تنگی" },
      { name: "Chest Congestion", urduName: "سینے میں جکڑن", synonyms: "rattling in chest, bronchial congestion" },
      { name: "Asthmatic Wheezing", urduName: "سانس میں سیٹی کی آواز", synonyms: "asthma, bronchospasm, دمہ" },
      { name: "Nasal Congestion", urduName: "ناک بند ہونا", synonyms: "blocked nose, stuffy nose, coryza, نزلہ" },
    ],
  },
  {
    category: "Cough and Throat",
    items: [
      { name: "Cough", urduName: "کھانسی", synonyms: "tussis, coughing fits, کھانسی" },
      { name: "Dry Cough", urduName: "خشک کھانسی", synonyms: "hacking cough, tickling cough, خشک کھانسی" },
      { name: "Productive Cough", urduName: "بلغم والی کھانسی", synonyms: "wet cough, phlegm, expectoration, بلغمی کھانسی" },
      { name: "Sore Throat", urduName: "گلے کی خراش / درد", synonyms: "pharyngitis, tonsillitis, throat pain, گلے کا درد" },
      { name: "Hoarseness of Voice", urduName: "آواز بیٹھنا", synonyms: "aphonia, laryngitis, loss of voice" },
    ],
  },
  {
    category: "Gastrointestinal Complaints",
    items: [
      { name: "Acidity", urduName: "تیزابیت", synonyms: "hyperacidity, sour eructations, acid reflux, معدے کی تیزابیت" },
      { name: "Heartburn", urduName: "سینے کی جلن", synonyms: "pyrosis, burning in chest, GERD, جلن" },
      { name: "Indigestion", urduName: "بدہضمی", synonyms: "dyspepsia, sluggish digestion, بدہضمی" },
      { name: "Bloating", urduName: "پیٹ پھولنا", synonyms: "distension, fullness of abdomen, اپھارہ" },
      { name: "Flatulence", urduName: "گیس / ریح", synonyms: "gas, wind, belching, گیس" },
    ],
  },
  {
    category: "Nausea and Vomiting",
    items: [
      { name: "Vomiting", urduName: "قے / الٹی", synonyms: "emesis, throwing up, vom, الٹی, قے" },
      { name: "Nausea", urduName: "متلی", synonyms: "queasiness, sick feeling, vomiting urge, متلی" },
      { name: "Retching", urduName: "ابکائی آنا", synonyms: "dry heaves, gagging, vomiting sensation, ابکائی" },
      { name: "Morning Vomiting", urduName: "صبح کی قے", synonyms: "morning sickness, early vomiting, vom" },
    ],
  },
  {
    category: "Abdominal Pain",
    items: [
      { name: "Abdominal Pain", urduName: "پیٹ درد", synonyms: "stomach ache, colic, belly pain, پیٹ کا درد" },
      { name: "Epigastric Pain", urduName: "معدے میں درد", synonyms: "gastritis pain, upper abdominal pain, معدے کا درد" },
      { name: "Abdominal Cramps", urduName: "پیٹ میں مروڑ", synonyms: "spasmodic colic, griping pain, مروڑ" },
      { name: "Right Hypochondriac Pain", urduName: "دائیں پسلی کے نیچے درد", synonyms: "liver region pain, biliary colic" },
    ],
  },
  {
    category: "Constipation and Diarrhea",
    items: [
      { name: "Constipation", urduName: "قبض", synonyms: "hard stools, straining, infrequent bowel, قبض" },
      { name: "Diarrhea", urduName: "اسہال / دست", synonyms: "watery stools, loose stools, پیچش, دست" },
      { name: "Loose Motion", urduName: "پتلے دست", synonyms: "frequent loose stools, diarrhea, دست" },
      { name: "Dysentery", urduName: "خونی پیچش / مروڑ", synonyms: "mucus stool, tenesmus, پیچش" },
    ],
  },
  {
    category: "Urinary Complaints",
    items: [
      { name: "Burning Urination", urduName: "پیشاب میں جلن", synonyms: "dysuria, scalding urine, UTI, پیشاب کی جلن" },
      { name: "Frequent Urination", urduName: "بار بار پیشاب آنا", synonyms: "polyuria, urinary frequency, کثرتِ بول" },
      { name: "Renal Colic", urduName: "گردے کا درد", synonyms: "kidney stone pain, flank pain, گردے کی پتھری کا درد" },
      { name: "Urinary Retention", urduName: "پیشاب کی رکاوٹ", synonyms: "hesitancy, incomplete voiding" },
    ],
  },
  {
    category: "Musculoskeletal Complaints",
    items: [
      { name: "Muscle Pain", urduName: "پٹھوں کا درد", synonyms: "myalgia, muscular soreness, body aches, پٹھوں میں کھنچاؤ" },
      { name: "Sciatica", urduName: "عرق النساء", synonyms: "radiating leg pain, nerve pain, لنگڑی کا درد" },
      { name: "Shoulder Stiffness", urduName: "کندھے کی اکڑن", synonyms: "frozen shoulder, scapular pain" },
      { name: "Heel Pain", urduName: "ایڑی کا درد", synonyms: "plantar fasciitis, calcaneal spur" },
    ],
  },
  {
    category: "Joint and Back Pain",
    items: [
      { name: "Joint Pain", urduName: "جوڑوں کا درد", synonyms: "arthralgia, arthritis, rheumatism, گٹھیا" },
      { name: "Knee Pain", urduName: "گھٹنے کا درد", synonyms: "knee stiffness, osteoarthritis, گھٹنوں کا درد" },
      { name: "Backache", urduName: "کمر درد", synonyms: "lumbago, lower back pain, spine pain, کمر کا درد" },
      { name: "Neck Pain", urduName: "گردن کا درد", synonyms: "cervicalgia, stiff neck, cervical spondylosis" },
    ],
  },
  {
    category: "Skin Complaints",
    items: [
      { name: "Skin Rash", urduName: "جلد پر دانے / سرخی", synonyms: "eruptions, dermatitis, eczema, خارش کے دانے" },
      { name: "Acne / Pimples", urduName: "کیل مہاسے", synonyms: "comedones, pustules, facial eruptions, مہاسے" },
      { name: "Dry Eczema", urduName: "خشک چنبل / ایگزیما", synonyms: "scaly skin, psoriasis, cracked skin, چنبل" },
      { name: "Hair Fall", urduName: "بال گرنا", synonyms: "alopecia, hair thinning, dandruff, گنج پن" },
    ],
  },
  {
    category: "Allergy and Itching",
    items: [
      { name: "Itching", urduName: "خارش", synonyms: "pruritus, scratching, skin irritation, کھجلی" },
      { name: "Urticaria / Hives", urduName: "پتی اچھلنا", synonyms: "wheals, allergic rash, چھپاکی" },
      { name: "Allergic Rhinitis", urduName: "الرجک نزلہ / چھینکیں", synonyms: "sneezing fits, hay fever, watery nose, چھینکیں" },
    ],
  },
  {
    category: "Sleep Disorders",
    items: [
      { name: "Insomnia", urduName: "بے خوابی", synonyms: "sleeplessness, disturbed sleep, نیند نہ آنا" },
      { name: "Unrefreshing Sleep", urduName: "ادھوری نیند", synonyms: "restless sleep, waking tired, frequent waking" },
      { name: "Nightmares", urduName: "ڈراؤنے خواب", synonyms: "frightful dreams, sleep terror" },
    ],
  },
  {
    category: "Mental and Emotional Symptoms",
    items: [
      { name: "Anxiety", urduName: "بے چینی / گھبراہٹ", synonyms: "restlessness, nervousness, panic, تشویش" },
      { name: "Irritability", urduName: "چڑچڑاپن", synonyms: "short temper, anger, impatience, غصہ" },
      { name: "Low Mood / Sadness", urduName: "اداسی / مایوسی", synonyms: "depression, grief, weeping tendency, اداسی" },
      { name: "Poor Concentration", urduName: "توجہ کی کمی", synonyms: "brain fog, forgetfulness, mental fatigue" },
    ],
  },
  {
    category: "Female Health Complaints",
    items: [
      { name: "Irregular Menses", urduName: "ماہواری کی بے قاعدگی", synonyms: "PCOS, delayed periods, oligomenorrhea, حیض کی خرابی" },
      { name: "Dysmenorrhea", urduName: "ماہواری کا درد", synonyms: "painful periods, menstrual cramps, پیٹ کے نچلے حصے میں درد" },
      { name: "Leucorrhea", urduName: "لیکوریا", synonyms: "vaginal discharge, white discharge, سیلان الرحم" },
      { name: "Menopausal Hot Flushes", urduName: "گرمی کے بھبھکے", synonyms: "hot flashes, perimenopause sweats" },
    ],
  },
  {
    category: "Children's Complaints",
    items: [
      { name: "Dentition Troubles", urduName: "دانت نکلنے کی تکالیف", synonyms: "teething diarrhea, irritable infant, دانت نکلنا" },
      { name: "Recurrent Tonsillitis", urduName: "بار بار گلے کے غدود سوجنا", synonyms: "enlarged tonsils, throat infection in child" },
      { name: "Bedwetting", urduName: "بستر پر پیشاب نکلنا", synonyms: "nocturnal enuresis, pediatric urinary" },
      { name: "Worm Infestation", urduName: "پیٹ کے کیڑے", synonyms: "helminthiasis, teeth grinding, پیٹ میں کیڑے" },
    ],
  },
  {
    category: "ENT Complaints",
    items: [
      { name: "Earache", urduName: "کان کا درد", synonyms: "otalgia, otitis media, ear discharge, کان درد" },
      { name: "Tinnitus", urduName: "کانوں میں آوازیں آنا", synonyms: "ringing in ears, buzzing in ears" },
      { name: "Sinusitis", urduName: "سائنس / نزلہ کا دباؤ", synonyms: "sinus headache, post-nasal drip, facial pressure" },
      { name: "Epistaxis", urduName: "نکسیر پھوٹنا", synonyms: "nosebleed, nasal bleeding, نکسیر" },
    ],
  },
  {
    category: "Eye Complaints",
    items: [
      { name: "Eye Redness & Watering", urduName: "آنکھوں کی سرخی اور پانی آنا", synonyms: "conjunctivitis, lacrimation, آشوبِ چشم" },
      { name: "Eye Strain", urduName: "آنکھوں کی تھکاوٹ", synonyms: "photophobia, blurred vision, آنکھوں میں درد" },
      { name: "Stye", urduName: "انجھن ہاری", synonyms: "hordeolum, eyelid swelling" },
    ],
  },
  {
    category: "Cardiovascular Complaints",
    items: [
      { name: "Chest Pain", urduName: "سینے میں درد", synonyms: "precordial pain, tightness in chest, سینے کا درد" },
      { name: "Palpitations", urduName: "دل کی دھڑکن تیز ہونا", synonyms: "racing heart, fluttering chest, خفقان" },
      { name: "Hypertension Symptoms", urduName: "بلڈ پریشر بڑھنا", synonyms: "high BP headache, occipital fullness, فشارِ خون" },
    ],
  },
  {
    category: "Neurological Complaints",
    items: [
      { name: "Numbness & Tingling", urduName: "سن ہونا / سوئیاں چبھنا", synonyms: "paresthesia, pins and needles, neuropathy, جھنجھناہٹ" },
      { name: "Tremors", urduName: "ہاتھوں پاؤں میں کپکپاہٹ", synonyms: "shaking hands, trembling, رعشہ" },
      { name: "Neuralgia", urduName: "عصبی درد", synonyms: "shooting nerve pain, trigeminal pain" },
    ],
  },
]);
