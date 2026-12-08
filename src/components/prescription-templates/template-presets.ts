export type PrescriptionLayoutId =
  | "classic-blue"
  | "elegant-green"
  | "modern-purple"
  | "luxury-gold"
  | "minimal-bw";

export type LegacyTemplatePresetId = "sage" | "clinical" | "floral" | "minimal";
export type TemplatePresetId = PrescriptionLayoutId | LegacyTemplatePresetId;

export interface PrescriptionLayoutConfig {
  number: 1 | 2 | 3 | 4 | 5;
  id: PrescriptionLayoutId;
  name: string;
  shortName: string;
  subtitle: string;
  tag: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchBg: string;
  inkMode: "color" | "low-ink";
}

export const ALLOWED_PRESCRIPTION_LAYOUTS: readonly PrescriptionLayoutId[] = [
  "classic-blue",
  "elegant-green",
  "modern-purple",
  "luxury-gold",
  "minimal-bw",
] as const;

export const DEFAULT_PRESCRIPTION_LAYOUT: PrescriptionLayoutId = "classic-blue";

export const PRESCRIPTION_LAYOUTS: PrescriptionLayoutConfig[] = [
  {
    number: 1,
    id: "classic-blue",
    name: "Classic Medical (Blue)",
    shortName: "Classic Blue",
    subtitle: "Traditional navy blue & white clinical frame with dual-column cards",
    tag: "Layout 1 • Default",
    swatchPrimary: "#0f2d59",
    swatchSecondary: "#047857",
    swatchBg: "#ffffff",
    inkMode: "color",
  },
  {
    number: 2,
    id: "elegant-green",
    name: "Elegant Green",
    shortName: "Elegant Green",
    subtitle: "Botanical emerald banner with horizontal patient strip & herbal table",
    tag: "Layout 2 • Botanical",
    swatchPrimary: "#065f46",
    swatchSecondary: "#10b981",
    swatchBg: "#f0fdf4",
    inkMode: "color",
  },
  {
    number: 3,
    id: "modern-purple",
    name: "Modern Purple",
    shortName: "Modern Purple",
    subtitle: "Contemporary asymmetric header with bento tiles & purple medicine cards",
    tag: "Layout 3 • Modern",
    swatchPrimary: "#5b21b6",
    swatchSecondary: "#7c3aed",
    swatchBg: "#f5f3ff",
    inkMode: "color",
  },
  {
    number: 4,
    id: "luxury-gold",
    name: "Luxury Gold",
    shortName: "Luxury Gold",
    subtitle: "Warm ivory parchment with double gold & muted maroon ceremonial borders",
    tag: "Layout 4 • Heritage",
    swatchPrimary: "#b45309",
    swatchSecondary: "#7f1d1d",
    swatchBg: "#fffdf7",
    inkMode: "color",
  },
  {
    number: 5,
    id: "minimal-bw",
    name: "Minimal Black & White",
    shortName: "Minimal B&W",
    subtitle: "Crisp monochrome typography & hairline rules optimized for economical printing",
    tag: "Layout 5 • Low-Ink",
    swatchPrimary: "#111827",
    swatchSecondary: "#6b7280",
    swatchBg: "#ffffff",
    inkMode: "low-ink",
  },
];

export function isValidPrescriptionLayout(
  value?: string | null
): value is PrescriptionLayoutId {
  if (!value) return false;
  return (ALLOWED_PRESCRIPTION_LAYOUTS as readonly string[]).includes(value);
}

/**
 * Normalizes canonical or legacy preset IDs into one of the 5 canonical layouts.
 * Existing doctors/tenants with legacy "sage", "clinical", or empty values
 * default to Layout 1 ("classic-blue") to preserve their existing design.
 */
export function normalizePrescriptionLayout(
  value?: string | null
): PrescriptionLayoutId {
  const clean = (value || "").trim().toLowerCase();
  switch (clean) {
    case "classic-blue":
    case "clinical":
    case "sage":
    case "":
      return "classic-blue";
    case "elegant-green":
      return "elegant-green";
    case "modern-purple":
      return "modern-purple";
    case "luxury-gold":
    case "floral":
      return "luxury-gold";
    case "minimal-bw":
    case "minimal":
      return "minimal-bw";
    default:
      return "classic-blue";
  }
}

/**
 * Selection hierarchy for new prescriptions:
 * 1. Doctor-specific saved preference
 * 2. Clinic-level default (Tenant.templatePreset)
 * 3. Layout 1 ("classic-blue")
 */
export function resolveDoctorDefaultLayout(options: {
  doctorLayout?: string | null;
  clinicLayout?: string | null;
}): PrescriptionLayoutId {
  if (isValidPrescriptionLayout(options.doctorLayout)) {
    return options.doctorLayout;
  }
  if (options.clinicLayout && options.clinicLayout.trim().length > 0) {
    return normalizePrescriptionLayout(options.clinicLayout);
  }
  return DEFAULT_PRESCRIPTION_LAYOUT;
}

/**
 * Historical prescription resolution:
 * - Explicit preview override takes precedence for temporary previewing.
 * - Saved prescription's own `layoutId` snapshot is preserved.
 * - Legacy prescriptions with `layoutId = null` always fall back to Layout 1 ("classic-blue")
 *   so changing a doctor's default never silently mutates old prescriptions.
 */
export function resolveHistoricalPrescriptionLayout(options: {
  overrideLayout?: string | null;
  prescriptionLayoutId?: string | null;
  doctorLayout?: string | null;
  clinicLayout?: string | null;
}): PrescriptionLayoutId {
  if (options.overrideLayout) {
    return normalizePrescriptionLayout(options.overrideLayout);
  }
  if (options.prescriptionLayoutId) {
    return normalizePrescriptionLayout(options.prescriptionLayoutId);
  }
  if (isValidPrescriptionLayout(options.doctorLayout)) {
    return options.doctorLayout;
  }
  if (options.clinicLayout && options.clinicLayout.trim().length > 0) {
    return normalizePrescriptionLayout(options.clinicLayout);
  }
  return DEFAULT_PRESCRIPTION_LAYOUT;
}

export function getPrescriptionLayoutConfig(
  layoutId?: string | null
): PrescriptionLayoutConfig {
  const id = normalizePrescriptionLayout(layoutId);
  return (
    PRESCRIPTION_LAYOUTS.find((l) => l.id === id) || PRESCRIPTION_LAYOUTS[0]
  );
}
