import {
  normalizePrescriptionLayout,
  type PrescriptionLayoutId,
} from "./template-presets";

export interface PrescriptionThemeTokens {
  id: PrescriptionLayoutId;
  primary: string;
  secondary: string;
  accent: string;
  headingText: string;
  subheadingText: string;
  doctorHeadingText: string;
  border: string;
  divider: string;
  softBg: string;
  sectionHeaderBg: string;
  sectionHeaderText: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconColor: string;
  logoContainerClass: string;
}

export const PRESCRIPTION_THEME_TOKENS: Record<
  PrescriptionLayoutId,
  PrescriptionThemeTokens
> = {
  "classic-blue": {
    id: "classic-blue",
    primary: "#0f2d59",
    secondary: "#047857",
    accent: "#1e40af",
    headingText: "text-emerald-950",
    subheadingText: "text-emerald-900",
    doctorHeadingText: "text-slate-900",
    border: "border-slate-300",
    divider: "border-slate-800",
    softBg: "bg-slate-50/70",
    sectionHeaderBg: "bg-[#0f2d59]",
    sectionHeaderText: "text-white",
    badgeBg: "bg-blue-50",
    badgeText: "text-[#0f2d59]",
    badgeBorder: "border-blue-200",
    iconColor: "text-emerald-700",
    logoContainerClass:
      "bg-white/90 border border-slate-200/90 rounded-xl p-1.5 shadow-2xs flex items-center justify-center shrink-0",
  },
  "elegant-green": {
    id: "elegant-green",
    primary: "#065f46",
    secondary: "#10b981",
    accent: "#047857",
    headingText: "text-white",
    subheadingText: "text-emerald-200",
    doctorHeadingText: "text-white",
    border: "border-emerald-200",
    divider: "border-emerald-200",
    softBg: "bg-emerald-50/60",
    sectionHeaderBg: "bg-emerald-800",
    sectionHeaderText: "text-white",
    badgeBg: "bg-emerald-700",
    badgeText: "text-white",
    badgeBorder: "border-emerald-700",
    iconColor: "text-emerald-700",
    logoContainerClass:
      "bg-white/95 border border-emerald-200 rounded-xl p-1.5 shadow-sm flex items-center justify-center shrink-0",
  },
  "modern-purple": {
    id: "modern-purple",
    primary: "#5b21b6",
    secondary: "#7c3aed",
    accent: "#6d28d9",
    headingText: "text-violet-950",
    subheadingText: "text-violet-700",
    doctorHeadingText: "text-white",
    border: "border-violet-200",
    divider: "border-violet-200",
    softBg: "bg-violet-50/60",
    sectionHeaderBg: "bg-violet-700",
    sectionHeaderText: "text-white",
    badgeBg: "bg-violet-100",
    badgeText: "text-violet-900",
    badgeBorder: "border-violet-300",
    iconColor: "text-violet-600",
    logoContainerClass:
      "bg-white/95 border border-violet-200 rounded-xl p-1.5 shadow-2xs flex items-center justify-center shrink-0",
  },
  "luxury-gold": {
    id: "luxury-gold",
    primary: "#b45309",
    secondary: "#7f1d1d",
    accent: "#d97706",
    headingText: "text-red-950",
    subheadingText: "text-amber-800",
    doctorHeadingText: "text-red-950",
    border: "border-amber-400/70",
    divider: "border-amber-600/70",
    softBg: "bg-amber-50/70",
    sectionHeaderBg: "bg-gradient-to-r from-red-950 via-red-900 to-amber-900",
    sectionHeaderText: "text-amber-50",
    badgeBg: "bg-amber-50",
    badgeText: "text-red-900",
    badgeBorder: "border-amber-600/60",
    iconColor: "text-amber-800",
    logoContainerClass:
      "bg-white/95 border border-amber-500/70 rounded-xl p-1.5 shadow-2xs flex items-center justify-center shrink-0 mb-1",
  },
  "minimal-bw": {
    id: "minimal-bw",
    primary: "#111827",
    secondary: "#4b5563",
    accent: "#000000",
    headingText: "text-black",
    subheadingText: "text-slate-700",
    doctorHeadingText: "text-black",
    border: "border-slate-400",
    divider: "border-black",
    softBg: "bg-slate-50/50",
    sectionHeaderBg: "bg-white",
    sectionHeaderText: "text-black",
    badgeBg: "bg-white",
    badgeText: "text-black",
    badgeBorder: "border-black",
    iconColor: "text-slate-800",
    logoContainerClass:
      "bg-white border border-slate-900 rounded-lg p-1.5 shadow-2xs flex items-center justify-center shrink-0",
  },
};

export function getPrescriptionThemeTokens(
  layoutId?: string | null
): PrescriptionThemeTokens {
  const normalized = normalizePrescriptionLayout(layoutId);
  return PRESCRIPTION_THEME_TOKENS[normalized];
}
