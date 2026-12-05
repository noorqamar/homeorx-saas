/**
 * Intelligent Homeopathic Medicine Bottle Label Abbreviation Engine (Title Case)
 *
 * Rules:
 * 1. Use Title Case for displayed medicine names (e.g., "Nux Vom.", "Carbo Veg.", "Natrum Mur.").
 * 2. Preserve the complete first word whenever it fits; abbreviate second/subsequent words intelligently
 *    and keep at least 2-3 recognizable components whenever possible.
 * 3. Abbreviate the first word only when the full-first + abbreviated-second form cannot fit on one line.
 * 4. Place the abbreviation period "." immediately after the abbreviated word, never before it.
 * 5. Respect verified manual abbreviations when provided without altering underlying database records.
 */

const CLASSICAL_WORD_ABBREVIATIONS: Record<string, string> = {
  VOMICA: "Vom.",
  VEGETABILIS: "Veg.",
  MURIATICUM: "Mur.",
  MURIATICA: "Mur.",
  CARBONICA: "Car.",
  CARBONICUM: "Car.",
  CLAVATUM: "Clav.",
  ALBUM: "Alb.",
  ALBA: "Alb.",
  NIGRICANS: "Nig.",
  NIGRA: "Nig.",
  PHOSPHORICUM: "Phos.",
  PHOSPHORICA: "Phos.",
  SULPHURICUM: "Sulph.",
  SULPHURICA: "Sulph.",
  SULPHURIS: "Sulph.",
  SULPHUR: "Sulph.",
  METALLICUM: "Met.",
  ACETICUM: "Acet.",
  NITRICUM: "Nit.",
  ARSENICOSUM: "Ars.",
  ARSENICUM: "Ars.",
  NATRUM: "Nat.",
  CALCAREA: "Calc.",
  CALCAREUM: "Calc.",
  LYCOPODIUM: "Lyc.",
  PULSATILLA: "Puls.",
  BELLADONNA: "Bell.",
  ACONITUM: "Acon.",
  CHAMOMILLA: "Cham.",
  IGNATIA: "Ign.",
  AMARA: "Am.",
  MONTANA: "Mont.",
  OFFICINALIS: "Off.",
  OFFICINALE: "Off.",
  SILICEA: "Sil.",
  SEPIA: "Sep.",
  LACHESIS: "Lach.",
  MERCURIUS: "Merc.",
  SOLUBILIS: "Sol.",
  VIVUS: "Viv.",
  RHUS: "Rhus",
  TOXICODENDRON: "Tox.",
  GELSEMIUM: "Gels.",
  SEMPERVIRENS: "Semp.",
  EUPATORIUM: "Eup.",
  PERFOLIATUM: "Perf.",
  IPECACUANHA: "Ipec.",
  SPONGIA: "Spong.",
  TOSTA: "Tost.",
  FLUORICUM: "Fl.",
  FLUORICA: "Fl.",
  IODATUM: "Iod.",
  BROMATUM: "Brom.",
  BICHROMICUM: "Bich.",
  CANADENSIS: "Can.",
  VIRGINIANA: "Virg.",
  SATIVA: "Sat.",
  SATIVUS: "Sat.",
  VULGARIS: "Vulg.",
  INDICA: "Ind.",
  INDICUS: "Ind.",
  CHINENSIS: "Chin.",
  MAJOR: "Maj.",
  MINOR: "Min.",
};

function toTitleCaseWord(word: string): string {
  if (!word) return "";
  // Preserve hyphenated parts in Title Case (e.g., "Nux-v." -> "Nux-v." or "Nux-V.")
  return word
    .split("-")
    .map((part) => {
      if (!part) return part;
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join("-");
}

/**
 * Sanitizes punctuation so trailing dots follow the word immediately,
 * stray leading dots (e.g. ".VOM", "Nux .Vom") never occur, and words use Title Case.
 */
export function normalizeAbbreviationPunctuation(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(^|\s)\.([A-Za-z0-9]+)/g, "$1$2.")
    .replace(/\.{2,}/g, ".");

  return cleaned
    .split(" ")
    .filter(Boolean)
    .map(toTitleCaseWord)
    .join(" ");
}

export function abbreviateWord(word: string): string {
  const clean = word.trim().replace(/^\.+|\.+$/g, "");
  if (!clean) return "";
  const upper = clean.toUpperCase();
  if (CLASSICAL_WORD_ABBREVIATIONS[upper]) {
    return CLASSICAL_WORD_ABBREVIATIONS[upper];
  }
  if (clean.length <= 4) {
    return toTitleCaseWord(clean);
  }
  return `${toTitleCaseWord(clean.slice(0, 4))}.`;
}

let measureCtx: CanvasRenderingContext2D | null | undefined;

export function fitsBottleLabelWidth(
  text: string,
  maxWidthPx = 32,
  fontSizePx = 3.8
): boolean {
  if (typeof document !== "undefined") {
    if (measureCtx === undefined) {
      try {
        const canvas = document.createElement("canvas");
        measureCtx = canvas.getContext("2d");
      } catch {
        measureCtx = null;
      }
    }
    if (measureCtx) {
      measureCtx.font = `900 ${fontSizePx}px sans-serif`;
      return measureCtx.measureText(text).width <= maxWidthPx;
    }
  }

  // Deterministic SSR/Node fallback scaled by bottle label width vs font size
  const effectiveLen =
    text.replace(/\./g, "").length + (text.match(/\./g)?.length ?? 0) * 0.45;
  const maxChars = (maxWidthPx / Math.max(fontSizePx, 1)) * 1.65;
  return effectiveLen <= maxChars;
}

export function isValidBottleManualAbbreviation(
  manualAbbreviation?: string | null,
  medicineName?: string
): boolean {
  if (!manualAbbreviation) return false;
  const clean = manualAbbreviation.trim();
  if (!clean || clean.includes("-")) return false;
  const abbrWords = clean.split(/\s+/).filter(Boolean);
  const medWords = (medicineName || "").trim().split(/\s+/).filter(Boolean);
  if (medWords.length >= 2 && abbrWords.length < 2) return false;
  if (abbrWords.length >= 2) {
    const secondLetters = abbrWords[1].replace(/[^A-Za-z]/g, "");
    if (secondLetters.length < 3) return false;
  }
  return true;
}

export function formatBottleMedicineLabel({
  medicineName,
  manualAbbreviation,
  maxWidthPx = 32,
  fontSizePx = 3.8,
}: {
  medicineName: string;
  manualAbbreviation?: string | null;
  maxWidthPx?: number;
  fontSizePx?: number;
}): string {
  // Only use manualAbbreviation if it is a genuine bottle-label abbreviation
  // (never repertory shorthand like "Nux-v.", "Carb-v.", or single-letter 2nd word like "Nux V.")
  if (isValidBottleManualAbbreviation(manualAbbreviation, medicineName)) {
    return normalizeAbbreviationPunctuation(manualAbbreviation!);
  }

  const clean = (medicineName || "Remedy").trim().replace(/\s+/g, " ");
  const words = clean.split(" ").filter(Boolean);

  if (words.length === 0) return "Remedy";

  // Single-word medicine
  if (words.length === 1) {
    const full = toTitleCaseWord(words[0]);
    if (fitsBottleLabelWidth(full, maxWidthPx, fontSizePx)) {
      return full;
    }
    return normalizeAbbreviationPunctuation(abbreviateWord(words[0]));
  }

  // Multi-word medicine (2+ words):
  // Keep first word complete whenever possible; abbreviate second & subsequent words.
  const firstFull = toTitleCaseWord(words[0]);
  const abbreviatedRest = words.slice(1, 3).map((w) => abbreviateWord(w));

  // Try preserving full first word + abbreviated 2nd (+ 3rd if 3-word name fits)
  if (words.length >= 3) {
    const threePartCandidate = normalizeAbbreviationPunctuation(
      `${firstFull} ${abbreviatedRest.join(" ")}`
    );
    if (fitsBottleLabelWidth(threePartCandidate, maxWidthPx, fontSizePx)) {
      return threePartCandidate;
    }
  }

  const twoPartRule1 = normalizeAbbreviationPunctuation(
    `${firstFull} ${abbreviatedRest[0]}`
  );
  if (fitsBottleLabelWidth(twoPartRule1, maxWidthPx, fontSizePx)) {
    return twoPartRule1;
  }

  // Abbreviate first word too only when Rule 1 cannot fit on one line,
  // still keeping at least 2 recognizable components (never just 1 word).
  const firstAbbr = abbreviateWord(words[0]);
  if (words.length >= 3) {
    const threePartCompact = normalizeAbbreviationPunctuation(
      `${firstAbbr} ${abbreviatedRest.join(" ")}`
    );
    if (fitsBottleLabelWidth(threePartCompact, maxWidthPx, fontSizePx)) {
      return threePartCompact;
    }
  }

  return normalizeAbbreviationPunctuation(`${firstAbbr} ${abbreviatedRest[0]}`);
}
