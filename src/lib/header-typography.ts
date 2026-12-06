export type HeaderFontStyleId =
  | "serif"
  | "sans"
  | "garamond"
  | "display"
  | "mono"
  | "signature"
  | "jameel-noori"
  | "noto-urdu";

export const DEFAULT_CLINIC_NAME_FONT_SIZE = 19;
export const DEFAULT_SUB_CLINIC_NAME_FONT_SIZE = 14;
export const DEFAULT_TAGLINE_FONT_SIZE = 10;
export const DEFAULT_DOCTOR_NAME_FONT_SIZE = 26;
export const DEFAULT_MONOGRAM_SIZE = 122;
export const DEFAULT_HEADER_FONT_STYLE: HeaderFontStyleId = "serif";

export const HEADER_FONT_STYLES: ReadonlyArray<{
  id: HeaderFontStyleId;
  label: string;
  fontFamily: string;
  isUrdu?: boolean;
}> = [
  {
    id: "jameel-noori",
    label: "Jameel Noori Nastaleeq — جمیل نوری نستعلیق (Urdu)",
    fontFamily: '"Jameel Noori Nastaleeq", var(--font-urdu), "Noto Nastaliq Urdu", serif',
    isUrdu: true,
  },
  {
    id: "noto-urdu",
    label: "Noto Nastaliq Urdu — نستعلیق اردو (Urdu)",
    fontFamily: 'var(--font-urdu), "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", serif',
    isUrdu: true,
  },
  {
    id: "serif",
    label: "Classic Serif (Georgia / Times)",
    fontFamily: 'Georgia, "Times New Roman", Times, serif',
  },
  {
    id: "sans",
    label: "Modern Clean Sans",
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
  {
    id: "garamond",
    label: "Editorial Classic (Palatino / Book)",
    fontFamily: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
  },
  {
    id: "display",
    label: "Bold Clinical Display",
    fontFamily: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  },
  {
    id: "mono",
    label: "Technical Monospace",
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  {
    id: "signature",
    label: "Calligraphic Script",
    fontFamily: 'var(--font-signature), "Brush Script MT", cursive',
  },
];

export function normalizeHeaderFontStyle(value?: string | null): HeaderFontStyleId {
  const found = HEADER_FONT_STYLES.find((s) => s.id === value);
  return found ? found.id : DEFAULT_HEADER_FONT_STYLE;
}

export function isUrduHeaderFontStyle(value?: string | null): boolean {
  const id = normalizeHeaderFontStyle(value);
  return id === "jameel-noori" || id === "noto-urdu";
}

export function resolveHeaderFontFamily(value?: string | null): string {
  const id = normalizeHeaderFontStyle(value);
  return (
    HEADER_FONT_STYLES.find((s) => s.id === id)?.fontFamily ||
    HEADER_FONT_STYLES.find((s) => s.id === DEFAULT_HEADER_FONT_STYLE)!.fontFamily
  );
}

export function clampClinicFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_CLINIC_NAME_FONT_SIZE;
  return Math.min(32, Math.max(12, Math.round(n)));
}

export function clampSubClinicFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SUB_CLINIC_NAME_FONT_SIZE;
  return Math.min(26, Math.max(10, Math.round(n)));
}

export function clampTaglineFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_TAGLINE_FONT_SIZE;
  return Math.min(18, Math.max(8, Math.round(n)));
}

export function clampDoctorFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_DOCTOR_NAME_FONT_SIZE;
  return Math.min(34, Math.max(14, Math.round(n)));
}

export function clampMonogramSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_MONOGRAM_SIZE;
  return Math.min(160, Math.max(64, Math.round(n)));
}
