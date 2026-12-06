import {
  normalizeMedicalEnglish,
  normalizeMedicalUrdu,
} from "./urdu-medical-translator";

export interface ClinicalSymptomOption {
  id: string;
  englishName: string;
  urduName: string;
  category: string;
  subcategory?: string | null;
  location?: string | null;
  sensation?: string | null;
  modalities?: string | null;
  aggravatingFactors?: string | null;
  amelioratingFactors?: string | null;
  concomitantSymptoms?: string | null;
  timeConditions?: string | null;
  laterality?: string | null;
  englishAliases?: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  normalizedSearchTerms?: string | null;
  linkedComplaintIds?: string[];
  linkedComplaintNames?: string[];
  isActive?: boolean;
}

/**
 * Bilingual search & filter for Clinical Symptoms (reuses Phase 1 normalization).
 * Supports English, Urdu, aliases, transliteration, partial text, and category filter.
 */
export function filterClinicalSymptoms(
  options: readonly ClinicalSymptomOption[],
  rawQuery: string,
  category?: string | null
): ClinicalSymptomOption[] {
  const cleanCat = (category || "").trim();
  const byCategory =
    cleanCat && cleanCat !== "ALL"
      ? options.filter((o) => o.category.toLowerCase() === cleanCat.toLowerCase())
      : options;

  const trimmed = (rawQuery || "").trim();
  if (!trimmed) return [...byCategory];

  const normEng = normalizeMedicalEnglish(trimmed);
  const normUrdu = normalizeMedicalUrdu(trimmed);

  const scored: Array<{ item: ClinicalSymptomOption; score: number }> = [];

  for (const item of byCategory) {
    const itemEng = normalizeMedicalEnglish(item.englishName);
    const itemUrdu = normalizeMedicalUrdu(item.urduName);
    const engAliases = normalizeMedicalEnglish(item.englishAliases);
    const translit = normalizeMedicalEnglish(item.transliteration);
    const urAliases = normalizeMedicalUrdu(item.urduAliases);
    const extra = [
      item.location,
      item.sensation,
      item.modalities,
      item.aggravatingFactors,
      item.amelioratingFactors,
      item.concomitantSymptoms,
      item.timeConditions,
      item.normalizedSearchTerms,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    let score = 0;
    if (normEng && itemEng === normEng) score = 100;
    else if (normUrdu && itemUrdu === normUrdu) score = 100;
    else if (normEng && itemEng.startsWith(normEng)) score = 90;
    else if (normUrdu && itemUrdu.startsWith(normUrdu)) score = 90;
    else if (normEng && itemEng.includes(normEng)) score = 75;
    else if (normUrdu && itemUrdu.includes(normUrdu)) score = 75;
    else if (
      normEng &&
      (engAliases.includes(normEng) ||
        translit.includes(normEng) ||
        extra.includes(normEng))
    ) {
      score = 65;
    } else if (normUrdu && urAliases.includes(normUrdu)) {
      score = 65;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score || a.item.englishName.localeCompare(b.item.englishName)
  );
  return scored.map((s) => s.item);
}
