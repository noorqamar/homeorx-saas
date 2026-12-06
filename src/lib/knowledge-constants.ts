export const SUPPORTED_SOURCE_TYPES = [
  "QUICK_PRESCRIBER",
  "REPERTORY",
  "HOMOEOPATHIC_MATERIA_MEDICA",
  "CLINICAL_REFERENCE",
  "BOOK",
  "STUDY_NOTES",
  "OTHER",
] as const;

/**
 * Returns true if the KnowledgeSource is a protected core clinical reference
 * (e.g., Quick Prescriber or Kent Repertory) that must never be permanently deleted.
 */
export function isProtectedKnowledgeSource(source: {
  slug?: string | null;
  sourceType?: string | null;
  name?: string | null;
}): boolean {
  const slug = (source.slug || "").trim().toLowerCase();
  const sourceType = (source.sourceType || "").trim().toUpperCase();
  const name = (source.name || "").trim().toLowerCase();

  return (
    slug === "quick-prescriber" ||
    slug === "kent-repertory" ||
    sourceType === "QUICK_PRESCRIBER" ||
    sourceType === "BUILTIN_QUICK_PRESCRIBER" ||
    name === "quick prescriber" ||
    name === "kent repertory"
  );
}
