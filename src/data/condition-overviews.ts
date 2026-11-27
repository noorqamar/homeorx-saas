export interface MedicalReference {
  title: string;
  source: string;
  url: string;
}

export interface ConditionOverview {
  whatIs: string;
  causesSummary: string;
  causesAndRiskFactors: string[];
  signsAndSymptoms: string[];
  urgentCareRedFlags: string[];
  howAssessed: string;
  treatmentAndCareOptions: string;
  references: MedicalReference[];
  lastReviewed: string;
}

export const LAST_MEDICALLY_REVIEWED = "November 27, 2026";

export const HOMEOPATHIC_CONSULTATION_NOTE =
  "Dr. Noor ul Qamar offers personalised homeopathic consultations as part of a broader wellbeing approach. Homeopathy should not replace emergency care, specialist assessment, or prescribed treatment. Do not stop prescribed medicines without advice from your prescribing clinician.";

export const BOOK_CONSULTATION_CTA =
  "For a personalised consultation, contact Dr. Noor ul Qamar Homeopathy Care on WhatsApp or call 03004627881.";

import { OVERVIEWS_SKIN_WOMEN } from "./overviews-skin-women";
import { OVERVIEWS_DIGESTIVE_RESP } from "./overviews-digestive-resp";
import { OVERVIEWS_JOINTS_GENERAL } from "./overviews-joints-general";

export const CONDITION_OVERVIEWS: Record<string, ConditionOverview> = {
  ...OVERVIEWS_SKIN_WOMEN,
  ...OVERVIEWS_DIGESTIVE_RESP,
  ...OVERVIEWS_JOINTS_GENERAL,
};

export function getConditionOverview(slug: string): ConditionOverview | undefined {
  return CONDITION_OVERVIEWS[slug];
}
