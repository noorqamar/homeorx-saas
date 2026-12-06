export type TreatmentCategory =
  | "Women's Health"
  | "Skin & Hair"
  | "Digestive Health"
  | "Respiratory Health"
  | "Joint & Pain Care"
  | "Men's Health"
  | "Child Health"
  | "General Wellness";

export const TREATMENT_CATEGORIES: {
  name: TreatmentCategory;
  slug: string;
  description: string;
  iconName: string;
}[] = [
  {
    name: "Women's Health",
    slug: "womens-health",
    description:
      "Supportive homeopathic care for PCOS, menstrual irregularities, fertility wellbeing, and hormonal balance.",
    iconName: "HeartHandshake",
  },
  {
    name: "Skin & Hair",
    slug: "skin-and-hair",
    description:
      "Holistic constitutional management for acne, eczema, psoriasis, alopecia, and chronic dermatological concerns.",
    iconName: "Sparkles",
  },
  {
    name: "Digestive Health",
    slug: "digestive-health",
    description:
      "Individualized support for acidity, IBS, chronic constipation, ulcerative colitis, and digestive system harmony.",
    iconName: "Activity",
  },
  {
    name: "Respiratory Health",
    slug: "respiratory-health",
    description:
      "Gentle therapies for allergic rhinitis, asthma support, chronic sinusitis, bronchitis, and seasonal sensitivities.",
    iconName: "Wind",
  },
  {
    name: "Joint & Pain Care",
    slug: "joint-and-pain-care",
    description:
      "Care plans for osteoarthritis, sciatica, back ache, gout, and systemic musculoskeletal stiffness.",
    iconName: "Bone",
  },
  {
    name: "Men's Health",
    slug: "mens-health",
    description:
      "Confidential and empathetic consultations for vitality, prostate wellness, and stress-induced concerns.",
    iconName: "Shield",
  },
  {
    name: "Child Health",
    slug: "child-health",
    description:
      "Gentle, non-invasive homeopathic care for pediatric recurrent colds, teething, digestion, and immunity support.",
    iconName: "Smile",
  },
  {
    name: "General Wellness",
    slug: "general-wellness",
    description:
      "Whole-person lifestyle and homeopathic constitutional support for sleep, anxiety, metabolic vitality, and fatigue.",
    iconName: "Sun",
  },
];
