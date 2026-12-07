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
 * Supports English, Urdu, aliases, transliteration, partial-word matching,
 * single-character word-start matching (e.g. "V" -> Vomiting, "C" -> Cough),
 * and category filtering.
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
  const isSingleChar = normEng.length === 1 && normUrdu.length === 0;

  const scored: Array<{ item: ClinicalSymptomOption; score: number }> = [];

  for (const item of byCategory) {
    const itemEng = normalizeMedicalEnglish(item.englishName);
    const itemEngWords = itemEng.split(" ").filter(Boolean);
    const itemUrdu = normalizeMedicalUrdu(item.urduName);
    const itemUrduWords = itemUrdu.split(" ").filter(Boolean);

    const engAliases = normalizeMedicalEnglish(item.englishAliases);
    const engAliasWords = engAliases.split(" ").filter(Boolean);
    const translit = normalizeMedicalEnglish(item.transliteration);
    const translitWords = translit.split(" ").filter(Boolean);
    const urAliases = normalizeMedicalUrdu(item.urduAliases);
    const urAliasWords = urAliases.split(" ").filter(Boolean);
    const linkedComplaints = (item.linkedComplaintNames || [])
      .map((n) => normalizeMedicalEnglish(n))
      .join(" ");

    const extra = [
      item.location,
      item.sensation,
      item.modalities,
      item.aggravatingFactors,
      item.amelioratingFactors,
      item.concomitantSymptoms,
      item.timeConditions,
      item.normalizedSearchTerms,
      linkedComplaints,
    ]
      .filter(Boolean)
      .map((s) => normalizeMedicalEnglish(s))
      .join(" ");

    let score = 0;

    if (normEng) {
      if (itemEng === normEng) score = Math.max(score, 100);
      else if (itemEng.startsWith(normEng)) score = Math.max(score, 92);
      else if (itemEngWords.some((w) => w.startsWith(normEng)))
        score = Math.max(score, 85);
      else if (
        engAliasWords.some((w) => w.startsWith(normEng)) ||
        translitWords.some((w) => w.startsWith(normEng))
      ) {
        score = Math.max(score, 78);
      } else if (!isSingleChar && itemEng.includes(normEng)) {
        score = Math.max(score, 70);
      } else if (
        !isSingleChar &&
        (engAliases.includes(normEng) ||
          translit.includes(normEng) ||
          extra.includes(normEng))
      ) {
        score = Math.max(score, 60);
      }
    }

    if (normUrdu) {
      if (itemUrdu === normUrdu) score = Math.max(score, 100);
      else if (itemUrdu.startsWith(normUrdu)) score = Math.max(score, 92);
      else if (itemUrduWords.some((w) => w.startsWith(normUrdu)))
        score = Math.max(score, 85);
      else if (itemUrdu.includes(normUrdu)) score = Math.max(score, 75);
      else if (
        urAliasWords.some((w) => w.startsWith(normUrdu)) ||
        urAliases.includes(normUrdu)
      ) {
        score = Math.max(score, 65);
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score || a.item.englishName.localeCompare(b.item.englishName)
  );

  // Deduplicate returned suggestions by canonical (normalized englishName + modalities/laterality/time)
  const seen = new Set<string>();
  const unique: ClinicalSymptomOption[] = [];
  for (const s of scored) {
    const key = [
      normalizeMedicalEnglish(s.item.englishName),
      normalizeMedicalEnglish(s.item.aggravatingFactors),
      normalizeMedicalEnglish(s.item.amelioratingFactors),
      normalizeMedicalEnglish(s.item.laterality),
      normalizeMedicalEnglish(s.item.timeConditions),
    ].join("|");
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(s.item);
    }
  }
  return unique;
}
