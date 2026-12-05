export interface ClinicalSeedEntry {
  name: string;
  category: string;
  sortOrder: number;
}

export function buildScopeKey(tenantId: string | null | undefined, name: string): string {
  const scope = tenantId && tenantId.trim().length > 0 ? tenantId.trim() : "GLOBAL";
  return `${scope}::${name.trim().toLowerCase()}`;
}

export const AGGRAVATING_FACTOR_CATEGORIES = [
  "Temperature and Weather",
  "Time and Periodicity",
  "Position and Movement",
  "Rest and Exertion",
  "Food and Digestion",
  "Touch and Sensory Stimuli",
  "Other Modalities",
] as const;

export const RELIEVING_FACTOR_CATEGORIES = [
  "Temperature",
  "Position",
  "Movement and Rest",
  "Food and Drinks",
  "Environmental and Other",
] as const;

export const INVESTIGATION_CATEGORIES = [
  "Complete Blood Count and Hematology",
  "Blood Glucose and Diabetes",
  "Kidney Function",
  "Liver Function",
  "Thyroid Function",
  "Lipid Profile",
  "Urine and Stool",
  "Vitamins and Minerals",
  "Inflammatory and Other Tests",
  "Imaging and Radiology",
  "Cardiac Investigations",
  "Respiratory Investigations",
  "Other Diagnostic Tests",
] as const;

function flattenCategories(
  groups: ReadonlyArray<{ category: string; items: ReadonlyArray<string> }>
): ClinicalSeedEntry[] {
  const result: ClinicalSeedEntry[] = [];
  let order = 1;
  for (const group of groups) {
    for (const item of group.items) {
      result.push({
        name: item,
        category: group.category,
        sortOrder: order++,
      });
    }
  }
  return result;
}

export const INITIAL_AGGRAVATING_FACTORS: ClinicalSeedEntry[] = flattenCategories([
  {
    category: "Temperature and Weather",
    items: [
      "Cold air",
      "Cold weather",
      "Damp weather",
      "Wet weather",
      "Heat",
      "Warm room",
      "Sudden temperature changes",
      "Draft of air",
    ],
  },
  {
    category: "Time and Periodicity",
    items: [
      "Morning",
      "Afternoon",
      "Evening",
      "Night",
      "After midnight",
      "Before midnight",
      "Periodic aggravation",
      "Specific hours",
    ],
  },
  {
    category: "Position and Movement",
    items: [
      "Motion",
      "Walking",
      "Standing",
      "Sitting",
      "Lying down",
      "Lying on affected side",
      "Turning in bed",
      "Initial movement",
      "Rising from sitting",
      "Prolonged standing",
    ],
  },
  {
    category: "Rest and Exertion",
    items: [
      "Physical exertion",
      "Overexertion",
      "Mental exertion",
      "After exercise",
      "Rest",
      "Lack of sleep",
    ],
  },
  {
    category: "Food and Digestion",
    items: [
      "Before meals",
      "After meals",
      "After specific foods",
      "Fatty food",
      "Spicy food",
      "Cold drinks",
      "Warm drinks",
      "Empty stomach",
    ],
  },
  {
    category: "Touch and Sensory Stimuli",
    items: [
      "Touch",
      "Pressure",
      "Light pressure",
      "Firm pressure",
      "Noise",
      "Light",
      "Odours",
    ],
  },
  {
    category: "Other Modalities",
    items: [
      "Emotional stress",
      "Anxiety",
      "Anger",
      "Suppressed perspiration",
      "Suppressed discharges",
      "Before menstruation",
      "During menstruation",
      "After menstruation",
    ],
  },
]);

export const INITIAL_RELIEVING_FACTORS: ClinicalSeedEntry[] = flattenCategories([
  {
    category: "Temperature",
    items: [
      "Warm applications",
      "Cold applications",
      "Fresh air",
      "Warm room",
      "Cool environment",
    ],
  },
  {
    category: "Position",
    items: [
      "Sitting upright",
      "Lying down",
      "Lying on affected side",
      "Changing position",
      "Elevating affected part",
    ],
  },
  {
    category: "Movement and Rest",
    items: [
      "Gentle movement",
      "Continuous walking",
      "Rest",
      "Gentle exercise",
      "Pressure",
      "Firm pressure",
      "Support",
    ],
  },
  {
    category: "Food and Drinks",
    items: [
      "After eating",
      "Warm drinks",
      "Cold drinks",
      "Small frequent meals",
    ],
  },
  {
    category: "Environmental and Other",
    items: [
      "Fresh open air",
      "Quiet environment",
      "Darkness",
      "Gentle warmth",
      "Removal of tight clothing",
      "After passing stool",
      "After passing urine",
      "After perspiration",
      "After discharge",
      "After sleep",
    ],
  },
]);

export const INITIAL_INVESTIGATIONS: ClinicalSeedEntry[] = flattenCategories([
  {
    category: "Complete Blood Count and Hematology",
    items: [
      "CBC",
      "Hemoglobin",
      "ESR",
      "Peripheral Blood Film",
      "Reticulocyte Count",
      "Platelet Count",
    ],
  },
  {
    category: "Blood Glucose and Diabetes",
    items: [
      "Fasting Blood Glucose",
      "Random Blood Glucose",
      "HbA1c",
      "Oral Glucose Tolerance Test",
    ],
  },
  {
    category: "Kidney Function",
    items: [
      "Serum Creatinine",
      "Blood Urea",
      "BUN",
      "eGFR",
      "Electrolytes",
    ],
  },
  {
    category: "Liver Function",
    items: [
      "LFT",
      "ALT",
      "AST",
      "Bilirubin",
      "Alkaline Phosphatase",
      "Albumin",
    ],
  },
  {
    category: "Thyroid Function",
    items: [
      "TSH",
      "Free T4",
      "Free T3",
    ],
  },
  {
    category: "Lipid Profile",
    items: [
      "Total Cholesterol",
      "LDL",
      "HDL",
      "Triglycerides",
    ],
  },
  {
    category: "Urine and Stool",
    items: [
      "Urine Complete Examination",
      "Urine Culture",
      "Stool Complete Examination",
      "Stool Occult Blood",
      "Stool Culture",
    ],
  },
  {
    category: "Vitamins and Minerals",
    items: [
      "Vitamin D",
      "Vitamin B12",
      "Serum Calcium",
      "Serum Magnesium",
      "Ferritin",
      "Iron Studies",
    ],
  },
  {
    category: "Inflammatory and Other Tests",
    items: [
      "CRP",
      "Rheumatoid Factor",
      "Anti-CCP",
      "ANA",
      "Uric Acid",
    ],
  },
  {
    category: "Imaging and Radiology",
    items: [
      "X-Ray",
      "Ultrasound",
      "Doppler Ultrasound",
      "CT Scan",
      "MRI",
      "Mammography",
      "DEXA Scan",
    ],
  },
  {
    category: "Cardiac Investigations",
    items: [
      "ECG",
      "Echocardiography",
      "Exercise Stress Test",
      "Holter Monitoring",
    ],
  },
  {
    category: "Respiratory Investigations",
    items: [
      "Chest X-Ray",
      "Spirometry",
      "Pulmonary Function Test",
    ],
  },
  {
    category: "Other Diagnostic Tests",
    items: [
      "Endoscopy",
      "Colonoscopy",
      "Biopsy",
      "Culture and Sensitivity",
    ],
  },
]);
