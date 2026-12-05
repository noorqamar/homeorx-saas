export interface MedicineCatalogItem {
  id: string;
  name: string;
  abbreviation?: string | null;
  commonName?: string | null;
  latinName?: string | null;
  category?: string | null;
}

function getMatchRank(item: MedicineCatalogItem, query: string): number {
  const name = item.name.toLowerCase();
  const abbr = (item.abbreviation || "").toLowerCase();
  const common = (item.commonName || "").toLowerCase();
  const latin = (item.latinName || "").toLowerCase();

  if (name === query || abbr === query) return 0;
  if (name.startsWith(query)) return 1;
  if (abbr.startsWith(query)) return 2;
  if (common.startsWith(query) || latin.startsWith(query)) return 3;
  if (name.includes(query)) return 4;
  if (abbr.includes(query)) return 5;
  if (common.includes(query) || latin.includes(query)) return 6;
  return -1;
}

/**
 * Filters and ranks homeopathic medicines in-memory from the first typed character.
 * Returns [] immediately when the query is empty or whitespace-only.
 */
export function filterMedicineCatalog<T extends MedicineCatalogItem>(
  catalog: readonly T[],
  term: string,
  limit = 30
): T[] {
  const query = term.trim().toLowerCase();
  if (!query) {
    return [];
  }

  const ranked: Array<{ item: T; rank: number }> = [];
  const seenIds = new Set<string>();

  for (const item of catalog) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    const rank = getMatchRank(item, query);
    if (rank >= 0) {
      seenIds.add(item.id);
      ranked.push({ item, rank });
    }
  }

  ranked.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.item.name.localeCompare(b.item.name);
  });

  return ranked.slice(0, limit).map((entry) => entry.item);
}
