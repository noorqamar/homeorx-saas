export type HeaderFontStyleId =
  | "serif"
  | "sans"
  | "garamond"
  | "display"
  | "mono"
  | "signature";

export const DEFAULT_CLINIC_NAME_FONT_SIZE = 19;
export const DEFAULT_DOCTOR_NAME_FONT_SIZE = 26;
export const DEFAULT_HEADER_FONT_STYLE: HeaderFontStyleId = "serif";

export const HEADER_FONT_STYLES: ReadonlyArray<{
  id: HeaderFontStyleId;
  label: string;
  fontFamily: string;
}> = [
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

export function resolveHeaderFontFamily(value?: string | null): string {
  const id = normalizeHeaderFontStyle(value);
  return (
    HEADER_FONT_STYLES.find((s) => s.id === id)?.fontFamily ||
    HEADER_FONT_STYLES[0].fontFamily
  );
}

export function clampClinicFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_CLINIC_NAME_FONT_SIZE;
  return Math.min(28, Math.max(12, Math.round(n)));
}

export function clampDoctorFontSize(value?: number | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_DOCTOR_NAME_FONT_SIZE;
  return Math.min(34, Math.max(14, Math.round(n)));
}
