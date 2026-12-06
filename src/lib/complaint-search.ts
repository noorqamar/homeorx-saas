export interface ChiefComplaintOption {
  id: string;
  tenantId: string | null;
  name: string;
  urduName?: string | null;
  category: string;
  subcategory?: string | null;
  description?: string | null;
  synonyms?: string | null;
  urduAliases?: string | null;
  transliteration?: string | null;
  normalizedSearchTerms?: string | null;
  language: string;
  isActive: boolean;
  displayOrder: number;
}

function getComplaintMatchRank(item: ChiefComplaintOption, query: string): number {
  const name = item.name.toLowerCase();
  const urdu = (item.urduName || "").toLowerCase();
  const synonyms = (item.synonyms || "").toLowerCase();
  const urduAliases = (item.urduAliases || "").toLowerCase();
  const transliteration = (item.transliteration || "").toLowerCase();
  const normalizedTerms = (item.normalizedSearchTerms || "").toLowerCase();
  const category = item.category.toLowerCase();
  const subcategory = (item.subcategory || "").toLowerCase();
  const lang = (item.language || "").toLowerCase();

  if (name === query || urdu === query) return 0;
  if (name.startsWith(query)) return 1;
  if (urdu.startsWith(query)) return 2;

  // Word-start match in name or synonym tokens (e.g. "vom" matches "Morning Vomiting" or "Nausea" with synonym "vomiting")
  const nameWords = name.split(/[\s,/()-]+/);
  if (nameWords.some((w) => w.startsWith(query))) return 3;

  const synTokens = [
    ...synonyms.split(/[,;]+/),
    ...urduAliases.split(/[,;]+/),
    ...transliteration.split(/[,;]+/),
  ].map((s) => s.trim());
  if (synTokens.some((tok) => tok.startsWith(query))) return 4;

  if (name.includes(query)) return 5;
  if (urdu.includes(query) || urduAliases.includes(query)) return 6;
  if (synonyms.includes(query) || transliteration.includes(query) || normalizedTerms.includes(query))
    return 7;
  if (category.includes(query) || subcategory.includes(query) || lang === query) return 8;
  return -1;
}

/**
 * Filters and ranks Chief Complaints in-memory from the first typed character.
 * Returns [] immediately for empty/whitespace queries.
 */
export function filterChiefComplaints<T extends ChiefComplaintOption>(
  catalog: readonly T[],
  term: string,
  limit = 20
): T[] {
  const query = term.trim().toLowerCase();
  if (!query) return [];

  const ranked: Array<{ item: T; rank: number }> = [];
  const seenIds = new Set<string>();

  for (const item of catalog) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    const rank = getComplaintMatchRank(item, query);
    if (rank >= 0) {
      seenIds.add(item.id);
      ranked.push({ item, rank });
    }
  }

  ranked.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.item.name.localeCompare(b.item.name);
  });

  return ranked.slice(0, limit).map((r) => r.item);
}

export function parseChiefComplaintLines(text?: string | null): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function serializeChiefComplaintLines(lines: readonly string[]): string {
  return lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");
}
