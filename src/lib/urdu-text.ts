const URDU_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Returns true if the string contains any Urdu/Arabic script characters.
 */
export function containsUrdu(text?: string | null): boolean {
  if (!text) return false;
  return URDU_CHAR_REGEX.test(text);
}

/**
 * Resolves explicit RTL direction for Urdu/mixed-Urdu text and LTR for English-only text.
 */
export function getTextDirection(text?: string | null): "rtl" | "ltr" {
  return containsUrdu(text) ? "rtl" : "ltr";
}
