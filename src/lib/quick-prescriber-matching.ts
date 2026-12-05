export type QuickPrescriberMatchType = "EXACT" | "PARTIAL" | "ALIAS";

export interface MatchableQuickPrescriberRemedy {
  id: string;
  remedyName: string;
  potency: string | null;
  combinationGroup: number;
  relationshipType: string;
  sequence: number;
  administrationNotes: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  needsManualReview: boolean;
  reviewNotes: string | null;
}

export interface MatchableQuickPrescriberEntry {
  id: string;
  entryKey: string;
  sourceId: string;
  sourceName: string;
  sourcePage: number;
  category: string;
  subcategory: string | null;
  symptom: string;
  symptomDescription: string | null;
  originalSourceText: string;
  generalNotes: string | null;
  remedies: MatchableQuickPrescriberRemedy[];
}

export interface QuickPrescriberComplaintMatch {
  entry: MatchableQuickPrescriberEntry;
  matchType: QuickPrescriberMatchType;
  matchedAlias?: string;
}

export interface ComplaintSuggestionGroup {
  complaint: string;
  matches: QuickPrescriberComplaintMatch[];
}

export interface SharedRemedyOccurrence {
  complaint: string;
  symptom: string;
  potency: string | null;
  relationshipType: string;
  administrationNotes: string | null;
  sourcePage: number;
}

export interface SharedRemedySummary {
  remedyName: string;
  occurrences: SharedRemedyOccurrence[];
}

export interface QuickPrescriberSuggestionsResult {
  perComplaint: ComplaintSuggestionGroup[];
  sharedRemedies: SharedRemedySummary[];
  combinedEntries: MatchableQuickPrescriberEntry[];
  hasDirectCombinedEntry: boolean;
  totalMatches: number;
}

/**
 * Curated, verified symptom aliases/synonyms mapped to terms present in the
 * imported Quick Prescriber dataset. Never invents remedies or potencies.
 */
const VERIFIED_SYMPTOM_ALIASES: Record<string, string[]> = {
  vomiting: ["vomit", "vomits", "continuous nausea"],
  vomit: ["vomiting", "vomits", "continuous nausea"],
  emesis: ["vomit", "vomits", "nausea"],
  "hair fall": ["alopecia"],
  "hair loss": ["alopecia"],
  baldness: ["alopecia"],
  piles: ["haemorrhoids"],
  hemorrhoids: ["haemorrhoids"],
  "loose motion": ["diarrhea", "loose stools", "dysentery"],
  "loose motions": ["diarrhea", "loose stools", "dysentery"],
  dysentry: ["dysentery"],
  "high bp": ["high blood pressure"],
  hypertension: ["high blood pressure"],
  "low bp": ["low blood pressure"],
  hypotension: ["low blood pressure"],
  bp: ["high blood pressure", "low blood pressure"],
  "blood pressure": ["high blood pressure", "low blood pressure"],
  "sore throat": ["swollen, burning sensation", "hoarse voice", "tonsilitis"],
  "throat pain": ["swollen, burning sensation", "tonsilitis"],
  tonsils: ["tonsilitis"],
  tonsillitis: ["tonsilitis"],
  "joint pain": ["knee", "sciatica", "back pain"],
  "knee pain": ["knee"],
  backache: ["back pain", "back pains"],
  "low back pain": ["back pain", "back pains"],
  "mouth ulcer": ["apthae"],
  "mouth ulcers": ["apthae"],
  ulcers: ["apthae"],
  diabetes: ["glycosuria"],
  "high sugar": ["glycosuria"],
  "urinary burning": ["burning micturition", "frequent urge to urinate"],
  dysuria: ["burning micturition", "frequent urge to urinate"],
  "frequent urination": ["frequent urge to urinate"],
  cold: ["common cold", "nose block"],
  coryza: ["common cold"],
  "runny nose": ["common cold"],
  "blocked nose": ["nose block"],
  "nasal congestion": ["nose block", "sinusitis"],
  earache: ["ear", "pain"],
  "ear pain": ["ear", "pain"],
  "ear wax": ["wax, excess"],
  pimples: ["acne"],
  "skin rash": ["urticaria", "eczema", "skin itches"],
  hives: ["urticaria"],
  itching: ["skin itches", "itching with pustules"],
  pruritus: ["skin itches", "itching with pustules"],
  gas: ["acute gas formation", "gas in abdomen post surgery"],
  flatulence: ["acute gas formation", "gas in abdomen post surgery"],
  bloating: ["acute gas formation", "indigestion"],
  "stomach pain": ["acute colic", "acidity", "indigestion"],
  "abdominal pain": ["acute colic", "abdomen pains"],
  heartburn: ["acidity"],
  periods: ["menses"],
  menstruation: ["menses"],
  dysmenorrhea: ["painful menses"],
  "painful periods": ["painful menses"],
  "heavy bleeding": ["profuse menses"],
  "white discharge": ["leucorrhoea"],
  "memory loss": ["weak memory"],
  weakness: ["general weakness", "debility"],
  fatigue: ["general weakness", "debility"],
  asthma: ["acute asthma"],
  "hot flashes": ["headaches and hot flushes"],
  "hot flushes": ["headaches and hot flushes"],
  "dry cough": ["teasing cough", "cough"],
  "insect bite": ["mosquito bites"],
  "anal fissure": ["fissure"],
  "enlarged prostate": ["prostate, enlarged"],
  bph: ["prostate, enlarged"],
  "erectile dysfunction": ["impotency"],
  seizures: ["epilepsy"],
  fits: ["epilepsy"],
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s/-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getAliasCandidates(normalizedComplaint: string): string[] {
  const candidates = new Set<string>();
  if (VERIFIED_SYMPTOM_ALIASES[normalizedComplaint]) {
    for (const term of VERIFIED_SYMPTOM_ALIASES[normalizedComplaint]) {
      candidates.add(term);
    }
  }
  for (const [aliasKey, targets] of Object.entries(VERIFIED_SYMPTOM_ALIASES)) {
    if (
      normalizedComplaint.includes(aliasKey) ||
      aliasKey.includes(normalizedComplaint)
    ) {
      if (normalizedComplaint.length >= 3) {
        for (const t of targets) candidates.add(t);
      }
    }
  }
  return Array.from(candidates);
}

export function matchSingleComplaint(
  rawComplaint: string,
  entries: MatchableQuickPrescriberEntry[]
): QuickPrescriberComplaintMatch[] {
  const clean = normalizeText(rawComplaint);
  if (!clean || clean.length < 2) return [];

  const results: QuickPrescriberComplaintMatch[] = [];
  const seenEntryIds = new Set<string>();

  // 1. Exact matches (symptom or normalized symptom without parentheticals)
  for (const entry of entries) {
    const symNorm = normalizeText(entry.symptom);
    const symBase = normalizeText(entry.symptom.replace(/\([^)]*\)/g, ""));
    if (symNorm === clean || (symBase && symBase === clean)) {
      seenEntryIds.add(entry.id);
      results.push({ entry, matchType: "EXACT" });
    }
  }

  // 2. Partial phrase / category / subcategory matches
  const tokens = clean.split(" ").filter((t) => t.length >= 3);
  for (const entry of entries) {
    if (seenEntryIds.has(entry.id)) continue;

    const haystacks = [
      normalizeText(entry.symptom),
      normalizeText(entry.symptomDescription || ""),
      normalizeText(entry.category),
      normalizeText(entry.subcategory || ""),
    ].filter(Boolean);

    const directSubstring = haystacks.some(
      (h) => h.includes(clean) || (h.length >= 4 && clean.includes(h))
    );
    const tokenMatch =
      tokens.length > 0 &&
      tokens.every((tok) => haystacks.some((h) => h.includes(tok)));

    if (directSubstring || tokenMatch) {
      seenEntryIds.add(entry.id);
      results.push({ entry, matchType: "PARTIAL" });
    }
  }

  // 3. Verified alias / synonym matches against actual imported entries
  const aliasTerms = getAliasCandidates(clean);
  if (aliasTerms.length > 0) {
    for (const entry of entries) {
      if (seenEntryIds.has(entry.id)) continue;

      const symNorm = normalizeText(entry.symptom);
      const descNorm = normalizeText(entry.symptomDescription || "");
      const catNorm = normalizeText(entry.category);

      for (const aliasTerm of aliasTerms) {
        if (
          symNorm.includes(aliasTerm) ||
          descNorm.includes(aliasTerm) ||
          catNorm === aliasTerm
        ) {
          seenEntryIds.add(entry.id);
          results.push({
            entry,
            matchType: "ALIAS",
            matchedAlias: aliasTerm,
          });
          break;
        }
      }
    }
  }

  return results;
}

export function matchComplaintsAgainstQuickPrescriber(
  rawComplaints: string[],
  entries: MatchableQuickPrescriberEntry[]
): QuickPrescriberSuggestionsResult {
  const uniqueComplaints: string[] = [];
  const seenComplaints = new Set<string>();

  for (const raw of rawComplaints) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seenComplaints.has(key)) {
      seenComplaints.add(key);
      uniqueComplaints.push(trimmed);
    }
  }

  const perComplaint: ComplaintSuggestionGroup[] = uniqueComplaints.map((complaint) => ({
    complaint,
    matches: matchSingleComplaint(complaint, entries),
  }));

  const totalMatches = perComplaint.reduce((acc, g) => acc + g.matches.length, 0);

  // Multiple complaint analysis: identify remedies occurring across 2+ complaints' matches
  const remedyMap = new Map<
    string,
    { displayName: string; complaintsSet: Set<string>; occurrences: SharedRemedyOccurrence[] }
  >();

  for (const group of perComplaint) {
    for (const m of group.matches) {
      for (const rem of m.entry.remedies) {
        const key = rem.remedyName.trim().toLowerCase();
        if (!remedyMap.has(key)) {
          remedyMap.set(key, {
            displayName: rem.remedyName.trim(),
            complaintsSet: new Set<string>(),
            occurrences: [],
          });
        }
        const bucket = remedyMap.get(key)!;
        bucket.complaintsSet.add(group.complaint.toLowerCase());
        bucket.occurrences.push({
          complaint: group.complaint,
          symptom: m.entry.symptom,
          potency: rem.potency,
          relationshipType: rem.relationshipType,
          administrationNotes: rem.administrationNotes,
          sourcePage: m.entry.sourcePage,
        });
      }
    }
  }

  const sharedRemedies: SharedRemedySummary[] = [];
  for (const bucket of remedyMap.values()) {
    if (bucket.complaintsSet.size >= 2) {
      sharedRemedies.push({
        remedyName: bucket.displayName,
        occurrences: bucket.occurrences,
      });
    }
  }
  sharedRemedies.sort((a, b) => b.occurrences.length - a.occurrences.length);

  // Check if any single source entry directly combines 2+ entered complaints
  const combinedEntries: MatchableQuickPrescriberEntry[] = [];
  if (uniqueComplaints.length >= 2) {
    const entryComplaintHits = new Map<string, { entry: MatchableQuickPrescriberEntry; count: number }>();
    for (const group of perComplaint) {
      const seenForThisComplaint = new Set<string>();
      for (const m of group.matches) {
        if (seenForThisComplaint.has(m.entry.id)) continue;
        seenForThisComplaint.add(m.entry.id);
        const cur = entryComplaintHits.get(m.entry.id);
        if (cur) cur.count += 1;
        else entryComplaintHits.set(m.entry.id, { entry: m.entry, count: 1 });
      }
    }
    for (const item of entryComplaintHits.values()) {
      if (item.count >= 2) combinedEntries.push(item.entry);
    }
  }

  return {
    perComplaint,
    sharedRemedies,
    combinedEntries,
    hasDirectCombinedEntry: combinedEntries.length > 0,
    totalMatches,
  };
}
