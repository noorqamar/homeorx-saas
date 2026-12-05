export interface LetterheadColorOption {
  name: string;
  hex: string;
}

export const DEFAULT_LETTERHEAD_COLOR = "#FFFFFF";

export const LETTERHEAD_COLOR_PALETTE: ReadonlyArray<LetterheadColorOption> = [
  { name: "Light Blue", hex: "#EAF3FF" },
  { name: "Light Green", hex: "#EAF7EF" },
  { name: "Light Pink", hex: "#FCEEF2" },
  { name: "Light Cream", hex: "#FFF7E8" },
  { name: "Light Lavender", hex: "#F2EEFF" },
  { name: "Light Aqua", hex: "#E8F7F7" },
  { name: "Light Peach", hex: "#FFF0E6" },
  { name: "Light Grey", hex: "#F2F4F7" },
  { name: "Light Mint", hex: "#EDFAF3" },
  { name: "White", hex: "#FFFFFF" },
];

const ALLOWED_HEX_MAP = new Map(
  LETTERHEAD_COLOR_PALETTE.map((c) => [c.hex.toUpperCase(), c.hex])
);

/**
 * Resolves a tenant's saved letterhead background color strictly from the
 * approved light palette, defaulting to White (#FFFFFF) when unset or legacy.
 */
export function resolveLetterheadBackgroundColor(value?: string | null): string {
  if (!value) return DEFAULT_LETTERHEAD_COLOR;
  const upper = value.trim().toUpperCase();
  return ALLOWED_HEX_MAP.get(upper) || DEFAULT_LETTERHEAD_COLOR;
}
