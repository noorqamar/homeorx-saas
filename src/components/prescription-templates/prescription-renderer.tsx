"use client";

import React from "react";
import { formatDate } from "@/lib/utils";
import { containsUrdu } from "@/lib/urdu-text";

function RxHeaderMark() {
  return (
    <span
      className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-gradient-to-br from-amber-300/25 via-amber-400/15 to-amber-500/10 border border-amber-300/75 shadow-sm ring-1 ring-amber-200/25 shrink-0"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 28"
        className="h-4.5 w-4.5 text-amber-300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Classic medical serif Rx monogram */}
        <path
          d="M5.5 6h2.2v14.5M5.5 6h6.4c2.9 0 4.8 1.55 4.8 4.05 0 2.35-1.75 3.8-4.4 4.05H7.7"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.6 14.1l9.8 10.2"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M14.2 24.1l7.4-6.9"
          stroke="currentColor"
          strokeWidth="2.15"
          strokeLinecap="round"
        />
        <path
          d="M5.2 20.5h4.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
import { PrescriptionVerificationBadge } from "./qr-code";
import { MedicineBottle } from "./medicine-bottle";
import {
  normalizePrescriptionLayout,
  type TemplatePresetId,
} from "./template-presets";
import { getPrescriptionThemeTokens } from "./theme-tokens";
import { normalizePrescriptionData } from "./layouts/shared";
import {
  ElegantGreenLayout,
  ModernPurpleLayout,
  LuxuryGoldLayout,
  MinimalBwLayout,
} from "./layouts/modern-layouts";
import {
  clampClinicFontSize,
  clampDoctorFontSize,
  clampMonogramSize,
  clampSubClinicFontSize,
  clampTaglineFontSize,
  isUrduHeaderFontStyle,
  resolveHeaderFontFamily,
} from "@/lib/header-typography";
import { resolveLetterheadBackgroundColor } from "@/lib/letterhead-colors";
import { resolveBackgroundThemePalette } from "./theme-tokens";
import {
  User,
  Calendar,
  Phone,
  Clock,
  CheckCircle2,
  TrendingUp,
  ClipboardList,
  FlaskConical,
  Leaf,
  MapPin,
  Mail,
} from "lucide-react";

// Helper to cleanly parse bilingual data into Line 1 (English) and Line 2 (Urdu)
function parseBilingual(text?: string | null): { en: string; ur: string } {
  if (!text) return { en: "—", ur: "" };

  const clean = text.trim();

  // Case 1: Separated by bullet "•"
  if (clean.includes("•")) {
    const parts = clean.split("•").map((s) => s.trim());
    return { en: parts[0] || "—", ur: parts[1] || "" };
  }

  // Case 2: Separated by slash " / "
  if (clean.includes(" / ")) {
    const parts = clean.split(" / ").map((s) => s.trim());
    return { en: parts[0] || "—", ur: parts[1] || "" };
  }

  // Check if string contains Urdu characters
  const hasUrdu = /[\u0600-\u06FF]/.test(clean);
  const hasEnglish = /[a-zA-Z]/.test(clean);

  if (hasUrdu && !hasEnglish) {
    return { en: "As directed", ur: clean };
  }

  return { en: clean, ur: "" };
}

/**
 * Removes administrative role suffixes (e.g. "(Super Admin)") and leading "Dr." prefix
 * so clinical prescriptions display only the clean doctor name below "HOMEOPATHIC DOCTOR".
 */
export function formatClinicalDoctorName(rawName?: string | null): string {
  const clean = (rawName || "")
    .replace(/\s*\((?:super\s*admin|platform\s*admin|admin)\)\s*$/i, "")
    .replace(/^\s*dr\.?\s+/i, "")
    .trim();
  return clean || "Noor ul Qamar";
}

export function splitClinicTitleLines(
  rawName: string,
  explicitSubName?: string | null
): { primary: string; secondary: string | null } {
  const clean = rawName.trim();
  const explicit = (explicitSubName || "").trim();
  if (explicit) {
    return {
      primary: clean,
      secondary: explicit,
    };
  }
  const match = clean.match(/^(.*?)\s+(homeopath(?:ic|y)?\s+clinic|homeopahic\s+clinic|clinic)$/i);
  if (match && match[1].trim()) {
    return {
      primary: match[1].trim(),
      secondary: match[2].trim(),
    };
  }
  return { primary: clean, secondary: null };
}

export function PrescriptionRenderer({
  rx,
  preset = "classic-blue",
  showVerification = true,
  fixedA4 = false,
}: {
  rx: any;
  preset?: TemplatePresetId;
  showVerification?: boolean;
  fixedA4?: boolean;
}) {
  const activeLayout = normalizePrescriptionLayout(preset);
  const classicTokens = getPrescriptionThemeTokens("classic-blue");
  if (activeLayout !== "classic-blue") {
    const normalizedData = normalizePrescriptionData(rx);
    if (activeLayout === "elegant-green") {
      return (
        <ElegantGreenLayout
          rx={rx}
          data={normalizedData}
          showVerification={showVerification}
          fixedA4={fixedA4}
        />
      );
    }
    if (activeLayout === "modern-purple") {
      return (
        <ModernPurpleLayout
          rx={rx}
          data={normalizedData}
          showVerification={showVerification}
          fixedA4={fixedA4}
        />
      );
    }
    if (activeLayout === "luxury-gold") {
      return (
        <LuxuryGoldLayout
          rx={rx}
          data={normalizedData}
          showVerification={showVerification}
          fixedA4={fixedA4}
        />
      );
    }
    return (
      <MinimalBwLayout
        rx={rx}
        data={normalizedData}
        showVerification={showVerification}
        fixedA4={fixedA4}
      />
    );
  }

  const tenant = rx.tenant || {};
  const doctor = rx.doctor || {};
  const patient = rx.patient || {};

  const isDemo =
    tenant.accountStatus === "demo" ||
    tenant.accountStatus === "pending_approval" ||
    doctor.accountStatus === "demo" ||
    doctor.accountStatus === "pending_approval";

  // Editable Clinic Theme configuration object (strictly scoped to this prescription's Tenant)
  const letterheadBackgroundColor = resolveLetterheadBackgroundColor(
    doctor.prescriptionColor || tenant.accentColor
  );
  const clinicTheme = {
    clinicName: tenant.clinicName || tenant.name || "Homeopathy Clinic",
    tagline: tenant.tagline || "Gentle. Natural. Effective.",
    doctorName: formatClinicalDoctorName(
      doctor.name || tenant.doctorName || "Homeopathic Doctor"
    ),
    credentials: doctor.qualification || tenant.credentials || "",
    regNo: doctor.registrationNumber || tenant.regNo || "",
    phone: doctor.phone || tenant.phone || "",
    email: tenant.email || "",
    address: tenant.address || "",
    logoUrl: typeof tenant.logo === "string" && tenant.logo.trim().length > 0 ? tenant.logo.trim() : "",
    doctorPhoto: tenant.doctorPhoto || doctor.photoUrl || "",
    digitalSignature: tenant.digitalSignature || "",
    accentColor: letterheadBackgroundColor,
    footerQuote:
      tenant.prescriptionFooter ||
      "Gentle • Permanent • Holistic Homeopathic Cure",
    headerTitle: tenant.prescriptionHeader || tenant.clinicName || tenant.name || "Homeopathy Clinic",
    timings: tenant.timings || "",
    clinicNameFontSize: clampClinicFontSize(tenant.clinicNameFontSize),
    clinicNameFontStyle: tenant.clinicNameFontStyle || "serif",
    subClinicName: tenant.subClinicName || "",
    subClinicNameFontSize: clampSubClinicFontSize(tenant.subClinicNameFontSize),
    subClinicNameFontStyle: tenant.subClinicNameFontStyle || "serif",
    taglineFontSize: clampTaglineFontSize(tenant.taglineFontSize),
    taglineFontStyle: tenant.taglineFontStyle || "serif",
    monogramSize: clampMonogramSize(tenant.monogramSize),
    doctorNameFontSize: clampDoctorFontSize(tenant.doctorNameFontSize),
    doctorNameFontStyle: tenant.doctorNameFontStyle || "serif",
  };

  // All prescribed remedies (from database items or fallback)
  const allItems: any[] =
    rx.items && rx.items.length > 0
      ? rx.items
      : [
          {
            medicineName: "Rhus Toxicodendron",
            potency: "200C",
            form: "Liquid Dilution",
            dose: "4 pills",
            frequency: "Twice daily (BD)",
            duration: "7-10 days",
            instructions: "Dissolve slowly on clean tongue. Take 15 mins before meals.",
          },
        ];

  // Dynamic pagination: Page 1 holds up to 5 items comfortably; subsequent pages hold up to 6 items
  const PAGE_1_CAPACITY = 5;
  const PAGE_N_CAPACITY = 6;

  const pages: any[][] = [];
  if (allItems.length <= PAGE_1_CAPACITY) {
    pages.push(allItems);
  } else {
    pages.push(allItems.slice(0, PAGE_1_CAPACITY));
    let remaining = allItems.slice(PAGE_1_CAPACITY);
    while (remaining.length > 0) {
      pages.push(remaining.slice(0, PAGE_N_CAPACITY));
      remaining = remaining.slice(PAGE_N_CAPACITY);
    }
  }

  // Format complaints
  const complaintLines = rx.chiefComplaint
    ? rx.chiefComplaint.split("\n").filter((l: string) => l.trim().length > 0)
    : [];

  // Advice lines (normalize legacy Urdu phrasing automatically)
  const rawAdvice = rx.generalInstructions
    ? rx.generalInstructions
        .split("\n")
        .filter((l: string) => l.trim().length > 0)
        .map((l: string) =>
          l
            .replace(/گولیاں ننگے ہاتھ نہ لگائیں/g, "گولیوں کو ننگے ہاتھ نہ لگائیں")
            .replace(/زبان پر چوسیں/g, "زبان پر رکھ کے چوسیں")
        )
    : [];

  // Dynamic Doctor-Selected Clinical Factors & Investigations (empty unless selected)
  const aggravatingFactors: Array<{ name: string; category?: string | null }> =
    Array.isArray(rx.aggravatingFactors) ? rx.aggravatingFactors : [];
  const relievingFactors: Array<{ name: string; category?: string | null }> =
    Array.isArray(rx.relievingFactors) ? rx.relievingFactors : [];
  const investigations: Array<{ name: string; category?: string | null; notes?: string | null }> =
    Array.isArray(rx.investigations) ? rx.investigations : [];
  const isBlankPreview = Boolean(rx?.isBlankPreview);
  const hasRightColumnContent =
    isBlankPreview ||
    aggravatingFactors.length > 0 ||
    relievingFactors.length > 0 ||
    rawAdvice.length > 0 ||
    investigations.length > 0;

  const clinicTitleLines = splitClinicTitleLines(
    clinicTheme.clinicName,
    clinicTheme.subClinicName
  );

  const clinicFontFamily = resolveHeaderFontFamily(clinicTheme.clinicNameFontStyle);
  const subClinicFontFamily = resolveHeaderFontFamily(clinicTheme.subClinicNameFontStyle);
  const taglineFontFamily = resolveHeaderFontFamily(clinicTheme.taglineFontStyle);
  const doctorFontFamily = resolveHeaderFontFamily(clinicTheme.doctorNameFontStyle);

  const isClinicUrdu = isUrduHeaderFontStyle(clinicTheme.clinicNameFontStyle);
  const isSubClinicUrdu = isUrduHeaderFontStyle(clinicTheme.subClinicNameFontStyle);
  const isTaglineUrdu = isUrduHeaderFontStyle(clinicTheme.taglineFontStyle);
  const isDoctorUrdu = isUrduHeaderFontStyle(clinicTheme.doctorNameFontStyle);
  const clinicSecondaryFontSize = clinicTheme.subClinicName
    ? clinicTheme.subClinicNameFontSize
    : clampSubClinicFontSize(Math.round(clinicTheme.clinicNameFontSize * 0.68));

  const bgTheme = resolveBackgroundThemePalette(clinicTheme.accentColor);

  // Reusable Clinic Header Component
  const renderClinicHeader = (pageNumber: number, totalPages: number) => (
    <div
      style={bgTheme ? { borderColor: bgTheme.primary } : undefined}
      className={fixedA4 ? "border-b-2 border-slate-800 pb-3" : "border-b-2 border-slate-800 pb-2.5 sm:pb-3"}
    >
      <div className={fixedA4 ? "grid grid-cols-[1fr_auto_1fr] items-start gap-3" : "grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-start gap-2.5 sm:gap-3 print:grid-cols-[1fr_auto_1fr]"}>
        {/* Left: Clinic Title (Top-Aligned, 2-Line Hierarchy), Tagline & Timings */}
        <div className={fixedA4 ? "min-w-0 text-left pt-2.5" : "w-full sm:w-auto min-w-0 text-center sm:text-left pt-2.5 print:text-left"}>
          <div className="space-y-0.5 min-w-0">
            <h1
              style={bgTheme ? { color: bgTheme.primary } : undefined}
              className="font-black text-emerald-950 tracking-tight"
            >
              <span
                dir="auto"
                className={`block ${isClinicUrdu ? "leading-[1.85]" : "uppercase leading-tight"}`}
                style={{
                  fontFamily: clinicFontFamily,
                  fontSize: `${clinicTheme.clinicNameFontSize}px`,
                }}
              >
                {clinicTitleLines.primary}
              </span>
              {clinicTitleLines.secondary && (
                <span
                  dir="auto"
                  className={`block font-extrabold text-emerald-900 mt-0.5 ${
                    isSubClinicUrdu ? "leading-[1.85]" : "uppercase tracking-wider leading-tight"
                  }`}
                  style={{
                    fontFamily: subClinicFontFamily,
                    fontSize: `${clinicSecondaryFontSize}px`,
                    color: bgTheme?.secondary,
                  }}
                >
                  {clinicTitleLines.secondary}
                </span>
              )}
            </h1>
            <p
              dir="auto"
              className={`text-slate-700 font-bold pt-0.5 ${
                isTaglineUrdu ? "leading-[1.85]" : "tracking-wide italic"
              }`}
              style={{
                fontFamily: taglineFontFamily,
                fontSize: `${clinicTheme.taglineFontSize}px`,
              }}
            >
              {clinicTheme.tagline}
            </p>
            {(clinicTheme.timings || clinicTheme.email || clinicTheme.address) && (
              <div
                className={
                  fixedA4
                    ? "space-y-0.5 pt-0.5 text-[8.5px] text-slate-700 font-medium"
                    : "space-y-0.5 pt-0.5 text-[8px] sm:text-[8.5px] text-slate-700 font-medium print:text-[8.5px]"
                }
              >
                {clinicTheme.timings && (
                  <div
                    className={
                      fixedA4
                        ? "flex items-start justify-start gap-1 text-emerald-900 font-semibold"
                        : "flex items-start justify-center sm:justify-start gap-1 text-emerald-900 font-semibold print:justify-start"
                    }
                  >
                    <Clock className="h-3 w-3 text-emerald-700 shrink-0 mt-0.5" />
                    <span className="break-words min-w-0">{clinicTheme.timings}</span>
                  </div>
                )}
                {clinicTheme.email && (
                  <div
                    className={
                      fixedA4
                        ? "flex items-start justify-start gap-1"
                        : "flex items-start justify-center sm:justify-start gap-1 print:justify-start"
                    }
                  >
                    <Mail className="h-2.5 w-2.5 text-slate-600 shrink-0 mt-0.5" />
                    <span className="break-all min-w-0">{clinicTheme.email}</span>
                  </div>
                )}
                {clinicTheme.address && (
                  <div
                    className={
                      fixedA4
                        ? "flex items-start justify-start gap-1"
                        : "flex items-start justify-center sm:justify-start gap-1 print:justify-start"
                    }
                  >
                    <MapPin className="h-2.5 w-2.5 text-slate-600 shrink-0 mt-0.5" />
                    <span className="break-words min-w-0">{clinicTheme.address}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center: Tenant-Specific Clinic Logo (or neutral empty space when unset) */}
        <div className="flex items-start justify-center justify-self-center shrink-0 -mt-1.5">
          {clinicTheme.logoUrl ? (
            <div className={classicTokens.logoContainerClass}>
              <img
                src={clinicTheme.logoUrl}
                alt={`${clinicTheme.clinicName} Logo`}
                style={{
                  width: `${clinicTheme.monogramSize}px`,
                  height: `${clinicTheme.monogramSize}px`,
                }}
                className="object-contain shrink-0 max-w-full"
              />
            </div>
          ) : (
            <div
              style={{
                width: `${clinicTheme.monogramSize}px`,
                height: `${clinicTheme.monogramSize}px`,
              }}
              className="shrink-0"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Right: Doctor Title & Credentials */}
        <div
          className={
            fixedA4
              ? "flex items-center w-auto shrink-0 justify-end justify-self-end text-right pt-2.5"
              : "flex items-center w-full sm:w-auto shrink-0 justify-start sm:justify-end justify-self-center sm:justify-self-end text-left sm:text-right border-t sm:border-t-0 border-slate-200 pt-2.5 print:border-t-0 print:pt-2.5 print:justify-end print:justify-self-end print:text-right"
          }
        >
          <div className={fixedA4 ? "space-y-0.5 text-right" : "space-y-0.5 text-left sm:text-right print:text-right"}>
            <p className={fixedA4 ? "text-[8.5px] font-bold text-emerald-800 uppercase tracking-widest leading-tight text-left" : "text-[8px] sm:text-[8.5px] font-bold text-emerald-800 uppercase tracking-widest leading-tight text-left"}>
              Homeopathic Doctor
            </p>
            <div className={fixedA4 ? "flex items-center justify-start gap-2" : "flex items-center justify-start gap-2"}>
              <h2
                dir="auto"
                className={`font-black text-slate-900 ${isDoctorUrdu ? "leading-[1.85]" : "leading-tight"}`}
                style={{
                  fontSize: `${clinicTheme.doctorNameFontSize}px`,
                  fontFamily: doctorFontFamily,
                }}
              >
                {clinicTheme.doctorName}
              </h2>
              {totalPages > 1 && (
                <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-300">
                  Page {pageNumber} of {totalPages}
                </span>
              )}
            </div>
            <div className={fixedA4 ? "flex items-center w-full gap-1.5" : "hidden sm:flex items-center w-full gap-1.5 print:flex"}>
              <div className="h-px bg-slate-400 flex-1" />
              <span className="text-slate-500 text-[8px] shrink-0">❧</span>
              <div className="h-px bg-slate-400 flex-1" />
            </div>
            <p className={fixedA4 ? "text-[10px] font-black text-slate-800 uppercase tracking-wider text-right" : "text-[9px] sm:text-[10px] font-black text-slate-800 uppercase tracking-wider text-right print:text-[10px]"}>
              {clinicTheme.credentials}
            </p>
            <p className={fixedA4 ? "text-[9px] text-slate-500 font-medium text-right" : "text-[8.5px] sm:text-[9px] text-slate-500 font-medium text-right"}>
              Reg. No: <strong className="text-slate-700 font-mono">{clinicTheme.regNo}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  // Reusable Prescription Footer Component
  const renderFooter = () => (
    <div className="pt-2 border-t-2 border-slate-800 relative mt-auto">
      <div className={fixedA4 ? "flex flex-row items-end justify-between gap-3" : "flex flex-col sm:flex-row items-center sm:items-end justify-between gap-3"}>
        {/* Left: Disclaimer Note */}
        <div className="text-[9px] text-slate-600 max-w-sm space-y-0.5 leading-snug">
          <p className="font-semibold text-slate-800">{clinicTheme.footerQuote}</p>
          <p>
            <strong>Note: </strong>This is a specialized classical homeopathic prescription based on the totality of symptoms. Not a substitute for acute emergency care.
          </p>
          <p className="text-[9px] text-slate-600 font-medium">
            Store homeopathic remedies away from direct sunlight, camphor, and strong aromas. Take with a clean spoon or dropper cap.
          </p>
        </div>

        {/* Center: Decorative Herbal Ornament */}
        <div className="flex items-center gap-1 text-emerald-800 shrink-0">
          <Leaf className="h-5 w-5 fill-emerald-700 text-emerald-900 rotate-[-15deg]" />
          <Leaf className="h-4 w-4 fill-emerald-600 text-emerald-800 rotate-[15deg] -ml-2" />
        </div>

        {/* Right: Homeopathic Doctor Name & Official Signature below */}
        <div className="flex flex-col items-end text-right space-y-1 shrink-0">
          <div className="inline-block text-left">
            <p className={fixedA4 ? "text-[8px] font-bold text-emerald-800 uppercase tracking-widest leading-tight text-left" : "text-[7.5px] sm:text-[8px] font-bold text-emerald-800 uppercase tracking-widest leading-tight text-left"}>
              Homeopathic Doctor
            </p>
            <p className={fixedA4 ? "text-[24px] font-black text-slate-900 font-serif leading-tight pb-0.5 border-b border-slate-700 text-left" : "text-xl sm:text-[24px] font-black text-slate-900 font-serif leading-tight pb-0.5 border-b border-slate-700 print:text-[24px] text-left"}>
              {clinicTheme.doctorName}
            </p>
          </div>
          {clinicTheme.digitalSignature ? (
            <div className="h-10 max-w-[192px] flex items-center justify-end pt-0.5">
              <img
                src={clinicTheme.digitalSignature}
                alt="Doctor Digital Signature"
                className="max-h-full object-contain"
              />
            </div>
          ) : (
            <div className="pt-1 select-none text-right">
              <div className="inline-flex items-center -rotate-6 origin-right">
                <svg
                  viewBox="0 0 28 32"
                  className="h-6 w-5 -mr-1.5 text-[#0b46b5] shrink-0 overflow-visible"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 25 C 2 14, 16 2, 23 11 C 27 16, 20 28, 22 31"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
                <span className={fixedA4 ? "font-signature text-[22px] leading-none text-[#0b46b5] tracking-normal" : "font-signature text-[20px] sm:text-[22px] leading-none text-[#0b46b5] tracking-normal print:text-[22px]"}>
                  {clinicTheme.doctorName}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Dual-Color Wave Accent Bar */}
      <div className="h-2 w-full mt-2 rounded-full overflow-hidden flex shadow-xs">
        <div className="h-full w-1/3 bg-emerald-800" />
        <div className="h-full w-1/3 bg-[#0f2d59]" />
        <div className="h-full w-1/3 bg-teal-600" />
      </div>

      {/* Doctor Phone & Clinic Address below bottom bar */}
      <div className={fixedA4 ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 pt-1 text-[9px] text-slate-700 font-semibold" : "flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 pt-1 text-[8.5px] sm:text-[9px] text-slate-700 font-semibold"}>
        <span className="inline-flex items-center gap-1">
          <Phone className="h-3 w-3 text-emerald-700 shrink-0" />
          <span className="font-mono">{clinicTheme.phone}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-right">
          <MapPin className="h-3 w-3 text-emerald-700 shrink-0" />
          <span>{clinicTheme.address}</span>
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 print:space-y-0">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;

        return (
          <div
            key={pageIdx}
            style={{ backgroundColor: letterheadBackgroundColor }}
            className={
              fixedA4
                ? "w-[794px] min-h-[1123px] mx-auto px-9 pt-4 pb-5 shadow-2xl print:shadow-none print:px-[10mm] print:pt-[4.5mm] print:pb-[6mm] print:m-0 print:w-[210mm] print:min-h-[295mm] print:max-h-[296mm] print:overflow-hidden flex flex-col justify-between border border-slate-300 rounded-none print:border-0 text-slate-900 a4-print-sheet a4-page relative font-sans"
                : "w-full max-w-[950px] mx-auto p-3 sm:px-9 sm:pt-4 sm:pb-5 shadow-2xl print:shadow-none print:px-[10mm] print:pt-[4.5mm] print:pb-[6mm] print:m-0 print:w-[210mm] flex flex-col justify-between border-2 border-slate-300 rounded-2xl print:rounded-none print:border-0 text-slate-900 a4-print-sheet a4-page transition-all relative overflow-hidden font-sans min-h-0 sm:min-h-[260mm] print:min-h-[295mm] print:max-h-[296mm]"
            }
          >
            {/* Watermark for Demo Trial */}
            {isDemo && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-[0.06] print:opacity-[0.10] select-none rotate-[-26deg]">
                <div className="text-center space-y-1">
                  <span className="text-4xl sm:text-6xl font-black tracking-widest text-slate-900 uppercase border-4 border-slate-900 px-8 py-2 rounded-3xl block">
                    DEMO TRIAL LETTERHEAD
                  </span>
                  <span className="text-xs sm:text-sm font-bold tracking-widest text-slate-900 uppercase block">
                    {clinicTheme.clinicName} • EVALUATION COPY
                  </span>
                </div>
              </div>
            )}

            {/* Page Inner Container */}
            <div className="space-y-3 flex-1 flex flex-col justify-between relative z-20">
              {/* Header (Identical on every page) */}
              {renderClinicHeader(pageIdx + 1, pages.length)}

              {isFirstPage ? (
                <>
                  {/* ================= 1. PATIENT INFORMATION & CHIEF COMPLAINTS ================= */}
                  <div className={fixedA4 ? "grid grid-cols-12 gap-3 items-stretch" : "grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch"}>
                    {/* Left: Patient Information Card (5 Cols) */}
                    <div className={fixedA4 ? "col-span-5 rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden flex flex-col" : "md:col-span-5 rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden flex flex-col"}>
                      <div className="bg-[#0f2d59] text-white px-3.5 py-1 text-center font-bold text-[10px] uppercase tracking-wider rounded-b-xl mx-2 shadow-xs">
                        PATIENT INFORMATION
                      </div>
                      <div className="p-3 space-y-1.5 text-xs flex-1 flex flex-col justify-center">
                        <div className="flex items-center text-[11px]">
                          <span className="w-28 text-slate-600 font-bold flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-[#0f2d59]" />
                            Patient Name
                          </span>
                          <span className="text-slate-400 font-bold mr-1">:</span>
                          <strong className="text-slate-900 font-bold text-xs break-words flex-1">
                            {isBlankPreview ? (
                              <span className="text-slate-300 font-normal select-none">__________________</span>
                            ) : (
                              patient.name || "—"
                            )}
                          </strong>
                        </div>

                        <div className="flex items-center text-[11px]">
                          <span className="w-28 text-slate-600 font-bold flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#0f2d59]" />
                            Age / Gender
                          </span>
                          <span className="text-slate-400 font-bold mr-1">:</span>
                          <span className="text-slate-800 font-bold text-xs">
                            {isBlankPreview ? (
                              <span className="text-slate-300 font-normal select-none">__________________</span>
                            ) : (
                              <>
                                {patient.age !== null && patient.age !== undefined && patient.age !== "" ? `${patient.age} Years` : "—"} / {patient.gender || "—"}
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center text-[11px]">
                          <span className="w-28 text-slate-600 font-bold flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#0f2d59]" />
                            Date
                          </span>
                          <span className="text-slate-400 font-bold mr-1">:</span>
                          <span className="text-slate-800 font-bold text-xs">
                            {isBlankPreview ? (
                              <span className="text-slate-300 font-normal select-none">__________________</span>
                            ) : (
                              formatDate(rx.prescriptionDate)
                            )}
                          </span>
                        </div>

                        <div className="flex items-center text-[11px]">
                          <span className="w-28 text-slate-600 font-bold flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-[#0f2d59]" />
                            Mobile / MR
                          </span>
                          <span className="text-slate-400 font-bold mr-1">:</span>
                          <span className="text-slate-900 font-mono font-bold text-xs truncate">
                            {isBlankPreview ? (
                              <span className="text-slate-300 font-sans font-normal select-none">__________________</span>
                            ) : (
                              [patient.phone || patient.whatsapp, patient.patientNumber].filter(Boolean).join(" • ") || "—"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Chief Complaints Card (7 Cols) */}
                    <div className={fixedA4 ? "col-span-7 rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden flex flex-col" : "md:col-span-7 rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden flex flex-col"}>
                      <div className="bg-[#0f2d59] text-white px-3.5 py-1 text-center font-bold text-[10px] uppercase tracking-wider rounded-b-xl mx-2 shadow-xs">
                        CHIEF COMPLAINTS
                      </div>
                      <div className="px-3 pt-2.5 pb-2.5 text-[11px] text-slate-800 flex-1 flex flex-col justify-start">
                        {complaintLines.length > 0 ? (
                          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 leading-snug list-none m-0 p-0">
                            {complaintLines.map((line: string, i: number) => {
                              const isUrdu = containsUrdu(line);
                              return (
                                <li
                                  key={i}
                                  dir={isUrdu ? "rtl" : "ltr"}
                                  style={{ unicodeBidi: "plaintext" }}
                                  className={`inline-flex items-center gap-1.5 text-slate-800 font-medium ${
                                    isUrdu ? "urdu-text text-right" : "text-left"
                                  }`}
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#0f2d59] shrink-0" />
                                  <span>{line}</span>
                                </li>
                              );
                            })}
                          </ul>
                        ) : isBlankPreview ? (
                          <div className="space-y-2.5 pt-1 select-none">
                            <div className="border-b border-dashed border-slate-200 h-4" />
                            <div className="border-b border-dashed border-slate-200 h-4" />
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[10.5px]">
                            No chief complaints recorded.
                          </p>
                        )}
                        {rx.clinicalNotes && String(rx.clinicalNotes).trim().length > 0 && (
                          <p className="mt-1.5 pt-1 border-t border-slate-100 text-[10px] text-slate-700">
                            <strong className="text-[#0f2d59]">Diagnosis / Notes: </strong>
                            <span>{rx.clinicalNotes}</span>
                          </p>
                        )}
                        {rx.symptoms && String(rx.symptoms).trim().length > 0 && (
                          <p className="mt-1 text-[10px] text-slate-700">
                            <strong className="text-[#0f2d59]">Symptoms: </strong>
                            <span>{rx.symptoms}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= 2. MAIN SECTION: ℞ PRESCRIPTION (LEFT) & MODALITIES / ADVICE (RIGHT) ================= */}
                  <div className={fixedA4 ? "grid grid-cols-12 gap-3 items-stretch flex-1" : "grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch flex-1"}>
                    {/* LEFT COLUMN: ℞ PRESCRIPTION (Contains ALL Prescribed Remedies with Dynamic Bottles) */}
                    <div
                      className={
                        hasRightColumnContent
                          ? fixedA4
                            ? "col-span-7 rounded-2xl border-2 border-[#0f2d59] bg-white shadow-md overflow-hidden flex flex-col"
                            : "md:col-span-7 rounded-2xl border-2 border-[#0f2d59] bg-white shadow-md overflow-hidden flex flex-col"
                          : fixedA4
                          ? "col-span-12 rounded-2xl border-2 border-[#0f2d59] bg-white shadow-md overflow-hidden flex flex-col"
                          : "md:col-span-12 rounded-2xl border-2 border-[#0f2d59] bg-white shadow-md overflow-hidden flex flex-col"
                      }
                    >
                      <div className="bg-[#0f2d59] text-white px-3.5 py-1.5 flex items-center justify-between font-bold text-[11px] uppercase tracking-[0.14em] border-b border-amber-400/30">
                        <div className="flex items-center gap-2.5">
                          <RxHeaderMark />
                          <span className="font-heading font-extrabold tracking-[0.16em] text-white">
                            PRESCRIPTION
                          </span>
                        </div>
                        {!isBlankPreview && (
                          <span className="text-[9.5px] text-emerald-300 font-sans normal-case tracking-normal">
                            {allItems.length} {allItems.length === 1 ? "Remedy Prescribed" : "Remedies Prescribed"}
                          </span>
                        )}
                      </div>

                      {/* Medicine Items List (Starts immediately from top, tightly spaced) */}
                      <div className={`${fixedA4 ? "p-3" : "p-2.5 sm:p-3"} divide-y divide-slate-100 flex-1 flex flex-col justify-start ${
                        pageItems.length >= 5 ? "space-y-1.5" : pageItems.length === 4 ? "space-y-2" : "space-y-2.5"
                      }`}>
                        {pageItems.map((item: any, idx: number) => {
                          const isBlankItem = isBlankPreview || Boolean(item?.isBlank);
                          const itemDose = parseBilingual(item.dose || "Single dose orally • 5 drops");
                          const itemFreq = parseBilingual(item.frequency || "Twice daily (BD)");
                          const globalIdx = idx + 1;
                          const ptClass = idx > 0 ? (pageItems.length >= 5 ? "pt-1.5" : pageItems.length === 4 ? "pt-2" : "pt-2.5") : "";

                          return (
                            <div key={idx} className={`flex items-center justify-between break-inside-avoid ${fixedA4 ? "gap-2.5" : "gap-2 sm:gap-2.5"} ${ptClass}`}>
                              {/* Left: Remedy Details */}
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="flex items-start gap-2">
                                  <span className="inline-flex items-center justify-center h-4.5 w-4.5 rounded-full bg-blue-100 text-[#0f2d59] text-[9.5px] font-black shrink-0 mt-0.5">
                                    {globalIdx}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block leading-none mb-0.5">
                                      MEDICINE &amp; POTENCY
                                    </span>
                                    {isBlankItem ? (
                                      <div className="h-5 border-b border-dashed border-slate-300 w-4/5 mt-0.5" />
                                    ) : (
                                      <h3 className={fixedA4 ? "flex items-baseline flex-wrap gap-x-2 gap-y-0.5 text-base font-bold text-[#0f2d59] font-clinical-serif tracking-normal leading-snug" : "flex items-baseline flex-wrap gap-x-2 gap-y-0.5 text-[15px] sm:text-base font-bold text-[#0f2d59] font-clinical-serif tracking-normal leading-snug"}>
                                        <span className="break-words">{item.medicineName}</span>
                                        <span className="inline-flex items-center shrink-0 px-1.5 py-0.5 rounded-md bg-blue-50 text-[#1d4ed8] border border-blue-200 font-sans font-bold text-[10.5px] leading-none">
                                          {item.potency}
                                        </span>
                                      </h3>
                                    )}
                                  </div>
                                </div>

                                <div className="space-y-0.5 text-xs pl-6.5">
                                  <div className="flex items-center gap-1.5 leading-tight">
                                    <strong className="text-slate-900 text-[10px] font-bold">DOSE:</strong>
                                    {isBlankItem ? (
                                      <span className="text-slate-300 text-[10.5px] select-none">__________________</span>
                                    ) : (
                                      <span className="text-slate-700 text-[10.5px] font-medium truncate">{itemDose.en}</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 leading-tight">
                                    <strong className="text-slate-900 text-[10px] font-bold">FREQ:</strong>
                                    {isBlankItem ? (
                                      <span className="text-slate-300 text-[10.5px] select-none">__________________</span>
                                    ) : (
                                      <>
                                        <span className="text-slate-700 text-[10.5px] font-medium truncate">{itemFreq.en}</span>
                                        {item.duration && (
                                          <span className="text-[#0f2d59] text-[10px] font-semibold">
                                            • {item.duration}
                                          </span>
                                        )}
                                      </>
                                    )}
                                  </div>
                                  {(isBlankItem || item.instructions) && (
                                    <div className="leading-tight pt-0.5">
                                      <strong className="text-slate-900 text-[9.5px] font-bold">INSTR: </strong>
                                      {isBlankItem ? (
                                        <span className="text-slate-300 text-[9.5px] select-none">___________________________</span>
                                      ) : (
                                        <span className="text-slate-600 italic text-[9.5px] line-clamp-1">
                                          {item.instructions}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right: Dropper Bottle Artwork (or empty slot in blank preview) */}
                              <div className={fixedA4 ? "shrink-0 flex flex-col items-center pl-2" : "shrink-0 flex flex-col items-center pl-1 sm:pl-2"}>
                                {isBlankItem ? (
                                  <div
                                    className="h-14 w-10 rounded-lg border border-dashed border-slate-200 bg-slate-50/50"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <MedicineBottle
                                    medicineName={item.medicineName}
                                    abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                                    potency={item.potency}
                                    form={item.form}
                                    index={idx}
                                    size={pageItems.length >= 4 ? "xs" : pageItems.length === 3 ? "sm" : "md"}
                                    variant={item.variant || item.bottleVariant}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Aggravating (top), Relieving (center), Investigations (lower-middle), Clinical Advice (bottom) */}
                    {hasRightColumnContent && (
                      <div className={fixedA4 ? "col-span-5 flex flex-col gap-1.5 h-full" : "md:col-span-5 flex flex-col gap-1.5 h-full"}>
                        {/* 1. Aggravating Factors (anchored at top) */}
                        {(isBlankPreview || aggravatingFactors.length > 0) && (
                          <div className="rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-xs space-y-0.5 shrink-0">
                            <div className="flex items-center gap-1.5 text-rose-800 font-black text-[11px] uppercase tracking-wide">
                              <div className="h-3.5 w-3.5 rounded-full bg-rose-100 flex items-center justify-center text-rose-700">
                                <TrendingUp className="h-2.5 w-2.5" />
                              </div>
                              <span>AGGRAVATING FACTORS</span>
                            </div>
                            {isBlankPreview ? (
                              <div className="h-4 border-b border-dashed border-slate-200 mx-1" />
                            ) : (
                              <ul className="text-[9.5px] text-slate-800 list-disc list-inside space-y-0.5 font-medium pl-1 leading-snug">
                                {aggravatingFactors.map((factor, fIdx) => (
                                  <li key={`${factor.name}-${fIdx}`}>{factor.name}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {(isBlankPreview || relievingFactors.length > 0) && (
                          <>
                            <div className="flex-[0.55] min-h-1" />
                            {/* 2. Relieving Factors (positioned slightly above center) */}
                            <div className="rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-xs space-y-0.5 shrink-0">
                              <div className="flex items-center gap-1.5 text-emerald-800 font-black text-[11px] uppercase tracking-wide">
                                <div className="h-3.5 w-3.5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                </div>
                                <span>RELIEVING FACTORS</span>
                              </div>
                              {isBlankPreview ? (
                                <div className="h-4 border-b border-dashed border-slate-200 mx-1" />
                              ) : (
                                <ul className="text-[9.5px] text-slate-800 list-disc list-inside space-y-0.5 font-medium pl-1 leading-snug">
                                  {relievingFactors.map((factor, fIdx) => (
                                    <li key={`${factor.name}-${fIdx}`}>{factor.name}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </>
                        )}

                        {(isBlankPreview || investigations.length > 0) && (
                          <>
                            <div className="flex-[1.1] min-h-1" />
                            {/* 3. Suggested Investigations (positioned above Clinical Advice with buffer) */}
                            <div className="rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-xs space-y-0.5 shrink-0">
                              <div className="flex items-center gap-1.5 text-[#0f2d59] font-black text-[10px] uppercase tracking-wider">
                                <FlaskConical className="h-3 w-3 text-blue-700" />
                                <span>SUGGESTED INVESTIGATIONS</span>
                              </div>
                              {isBlankPreview ? (
                                <div className="h-4 border-b border-dashed border-slate-200 mx-1" />
                              ) : (
                                <ul className="text-[9px] text-slate-800 list-disc list-inside space-y-0.5 font-medium pl-1 leading-snug">
                                  {investigations.map((inv, iIdx) => (
                                    <li key={`${inv.name}-${iIdx}`}>
                                      <span>{inv.name}</span>
                                      {inv.notes && inv.notes.trim().length > 0 && (
                                        <span className="text-slate-500 italic"> — {inv.notes}</span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </>
                        )}

                        {/* 4. Clinical Advice & Instructions (always anchored at bottom) */}
                        {(isBlankPreview || rawAdvice.length > 0) && (
                          <div className="mt-auto pt-2 shrink-0">
                            <div className="rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-xs space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[#0f2d59] font-black text-[11px] uppercase tracking-wider">
                                <ClipboardList className="h-3.5 w-3.5 text-emerald-700" />
                                <span>CLINICAL ADVICE &amp; INSTRUCTIONS</span>
                              </div>
                              {isBlankPreview ? (
                                <div className="space-y-2 py-1 px-1">
                                  <div className="h-3.5 border-b border-dashed border-slate-200" />
                                  <div className="h-3.5 border-b border-dashed border-slate-200" />
                                </div>
                              ) : (
                                <ul className="text-[9.5px] text-slate-800 list-disc list-inside space-y-1 font-medium pl-1 leading-snug">
                                  {rawAdvice.map((a: string, aIdx: number) => {
                                    const isUrdu = containsUrdu(a);
                                    return (
                                      <li
                                        key={aIdx}
                                        dir={isUrdu ? "rtl" : "ltr"}
                                        style={{ unicodeBidi: "plaintext" }}
                                        className={
                                          isUrdu
                                            ? "urdu-text text-right pr-1 leading-[1.95]"
                                            : "text-left"
                                        }
                                      >
                                        {a}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* ================= SUBSEQUENT PAGE: CONTINUATION ================= */
                <div className="space-y-4 flex-1 flex flex-col">
                  {/* Continuation Patient Banner */}
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 text-xs">
                    <span className="text-[#0f2d59] font-bold">
                      Patient: <strong className="text-slate-900">{patient.name || "Ahmad Khan"}</strong> ({patient.age || 29} Y / {patient.gender || "Male"})
                    </span>
                    <span className="text-slate-500 font-mono text-[11px]">
                      Date: {formatDate(rx.prescriptionDate)}
                    </span>
                    <span className="text-emerald-700 font-black text-[11px] uppercase tracking-wider">
                      Prescription Continuation (Page {pageIdx + 1} of {pages.length})
                    </span>
                  </div>

                  {/* Medicines Card for Continued Page */}
                  <div className="rounded-2xl border-2 border-[#0f2d59] bg-white shadow-md overflow-hidden flex-1 flex flex-col">
                    <div className="bg-[#0f2d59] text-white px-4 py-1.5 flex items-center justify-between font-bold text-xs uppercase tracking-[0.14em] border-b border-amber-400/30">
                      <div className="flex items-center gap-2.5">
                        <RxHeaderMark />
                        <span className="font-heading font-extrabold tracking-[0.14em]">
                          CONTINUED REMEDIES
                        </span>
                      </div>
                      <span className="text-[10px] text-emerald-300 font-sans normal-case tracking-normal">
                        Remedies {pageIdx * PAGE_1_CAPACITY + 1} to {pageIdx * PAGE_1_CAPACITY + pageItems.length}
                      </span>
                    </div>

                    <div className="p-3 space-y-2.5 divide-y divide-slate-100 flex-1">
                      {pageItems.map((item: any, idx: number) => {
                        const itemDose = parseBilingual(item.dose || "Single dose orally • 5 drops");
                        const itemFreq = parseBilingual(item.frequency || "Twice daily (BD)");
                        const globalIdx = pageIdx * PAGE_1_CAPACITY + idx + 1;

                        return (
                          <div key={idx} className={`flex items-center justify-between gap-2.5 ${idx > 0 ? "pt-2.5" : ""}`}>
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-start gap-1.5">
                                <span className="inline-flex items-center justify-center h-4.5 w-4.5 rounded-full bg-blue-100 text-[#0f2d59] text-[9.5px] font-black shrink-0 mt-0.5">
                                  {globalIdx}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">
                                    MEDICINE &amp; POTENCY
                                  </span>
                                  <h3 className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 text-sm sm:text-[15px] font-bold text-[#0f2d59] font-clinical-serif tracking-normal leading-snug">
                                    <span className="break-words">{item.medicineName}</span>
                                    <span className="inline-flex items-center shrink-0 px-1.5 py-0.5 rounded-md bg-blue-50 text-[#1d4ed8] border border-blue-200 font-sans font-bold text-[10px] leading-none">
                                      {item.potency}
                                    </span>
                                  </h3>
                                </div>
                              </div>

                              <div className="space-y-0.5 text-[9.5px] pl-6">
                                <div>
                                  <strong className="text-slate-900 text-[9.5px]">DOSE: </strong>
                                  <span className="text-slate-700 text-[10px] font-medium">{itemDose.en}</span>
                                </div>
                                <div>
                                  <strong className="text-slate-900 text-[9.5px]">FREQUENCY: </strong>
                                  <span className="text-slate-700 text-[10px] font-medium">{itemFreq.en}</span>
                                </div>
                                {item.instructions && (
                                  <div className="pt-0.5">
                                    <strong className="text-slate-900 text-[9px]">INSTRUCTIONS: </strong>
                                    <span className="text-slate-600 italic text-[9px]">
                                      {item.instructions}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 flex flex-col items-center pl-1">
                              <MedicineBottle
                                medicineName={item.medicineName}
                                abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                                potency={item.potency}
                                form={item.form}
                                index={pageIdx * PAGE_1_CAPACITY + idx}
                                size="sm"
                                variant={item.variant || item.bottleVariant}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Footer with Doctor Signature */}
              {renderFooter()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
