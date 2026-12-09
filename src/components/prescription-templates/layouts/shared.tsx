"use client";

import React from "react";
import { formatDate } from "@/lib/utils";
import { containsUrdu } from "@/lib/urdu-text";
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

export interface NormalizedClinicTheme {
  clinicName: string;
  tagline: string;
  doctorName: string;
  credentials: string;
  regNo: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  logoUrl: string;
  digitalSignature: string;
  accentColor: string;
  footerQuote: string;
  timings: string;
  clinicNameFontSize: number;
  clinicNameFontStyle: string;
  subClinicName: string;
  subClinicNameFontSize: number;
  subClinicNameFontStyle: string;
  taglineFontSize: number;
  taglineFontStyle: string;
  monogramSize: number;
  doctorNameFontSize: number;
  doctorNameFontStyle: string;
  clinicTitleLines: { primary: string; secondary: string | null };
  clinicFontFamily: string;
  subClinicFontFamily: string;
  taglineFontFamily: string;
  doctorFontFamily: string;
  isClinicUrdu: boolean;
  isSubClinicUrdu: boolean;
  isTaglineUrdu: boolean;
  isDoctorUrdu: boolean;
  clinicSecondaryFontSize: number;
}

export interface NormalizedPrescriptionData {
  tenant: any;
  doctor: any;
  patient: any;
  isDemo: boolean;
  isBlankPreview: boolean;
  clinicTheme: NormalizedClinicTheme;
  allItems: any[];
  pages: any[][];
  complaintLines: string[];
  symptomLines: string[];
  clinicalNotesText: string;
  rawAdvice: string[];
  aggravatingFactors: Array<{ name: string; category?: string | null }>;
  relievingFactors: Array<{ name: string; category?: string | null }>;
  investigations: Array<{ name: string; category?: string | null; notes?: string | null }>;
  formattedDate: string;
  patientName: string;
  patientAgeGender: string;
  patientPhone: string;
  patientMrNumber: string;
}

export function parseBilingual(text?: string | null): { en: string; ur: string } {
  if (!text) return { en: "—", ur: "" };
  const clean = text.trim();
  if (clean.includes("•")) {
    const parts = clean.split("•").map((s) => s.trim());
    return { en: parts[0] || "—", ur: parts[1] || "" };
  }
  if (clean.includes(" / ")) {
    const parts = clean.split(" / ").map((s) => s.trim());
    return { en: parts[0] || "—", ur: parts[1] || "" };
  }
  const hasUrdu = /[\u0600-\u06FF]/.test(clean);
  const hasEnglish = /[a-zA-Z]/.test(clean);
  if (hasUrdu && !hasEnglish) {
    return { en: "As directed", ur: clean };
  }
  return { en: clean, ur: "" };
}

export function formatClinicalDoctorName(rawName?: string | null): string {
  const clean = (rawName || "")
    .replace(/\s*\((?:super\s*admin|platform\s*admin|admin)\)\s*$/i, "")
    .replace(/^\s*dr\.?\s+/i, "")
    .trim();
  return clean || "Homeopathic Doctor";
}

export function splitClinicTitleLines(
  rawName: string,
  explicitSubName?: string | null
): { primary: string; secondary: string | null } {
  const clean = rawName.trim();
  const explicit = (explicitSubName || "").trim();
  if (explicit) {
    return { primary: clean, secondary: explicit };
  }
  const match = clean.match(/^(.*?)\s+(homeopath(?:ic|y)?\s+clinic|homeopahic\s+clinic|clinic)$/i);
  if (match && match[1].trim()) {
    return { primary: match[1].trim(), secondary: match[2].trim() };
  }
  return { primary: clean, secondary: null };
}

export interface BlankPreviewBranding {
  name?: string | null;
  qualification?: string | null;
  registrationNumber?: string | null;
  clinicName?: string | null;
  subClinicName?: string | null;
  tagline?: string | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  timings?: string | null;
  logo?: string | null;
  digitalSignature?: string | null;
  prescriptionFooter?: string | null;
  accentColor?: string | null;
  clinicNameFontSize?: number | null;
  clinicNameFontStyle?: string | null;
  subClinicNameFontSize?: number | null;
  subClinicNameFontStyle?: string | null;
  taglineFontSize?: number | null;
  taglineFontStyle?: string | null;
  doctorNameFontSize?: number | null;
  doctorNameFontStyle?: string | null;
  monogramSize?: number | null;
  showQrCode?: boolean | null;
  templatePreset?: string | null;
}

/**
 * Single reusable blank prescription preview model for Layout Settings.
 * Contains ONLY fixed clinic identity from the authenticated doctor's profile
 * and zero patient, remedy, or clinical values.
 */
export function buildBlankPrescriptionPreview(branding?: BlankPreviewBranding | null) {
  return {
    id: "blank-preview",
    isBlankPreview: true,
    prescriptionNumber: "",
    prescriptionDate: null,
    chiefComplaint: "",
    symptoms: "",
    clinicalNotes: "",
    generalInstructions: "",
    aggravatingFactors: [],
    relievingFactors: [],
    investigations: [],
    items: [
      {
        id: "blank-item-1",
        isBlank: true,
        medicineName: "",
        potency: "",
        form: "",
        dose: "",
        frequency: "",
        duration: "",
        instructions: "",
      },
    ],
    patient: {
      name: "",
      age: null,
      gender: "",
      phone: "",
      whatsapp: "",
      patientNumber: "",
    },
    doctor: {
      name: branding?.name || "",
      qualification: branding?.qualification || "",
      registrationNumber: branding?.registrationNumber || "",
      digitalSignature: branding?.digitalSignature || null,
      doctorNameFontSize: branding?.doctorNameFontSize,
      doctorNameFontStyle: branding?.doctorNameFontStyle,
    },
    tenant: {
      name: branding?.clinicName || "",
      clinicName: branding?.clinicName || "",
      subClinicName: branding?.subClinicName || null,
      tagline: branding?.tagline || "",
      address: branding?.address || "",
      email: branding?.email || "",
      phone: branding?.phone || "",
      timings: branding?.timings || "",
      logo: branding?.logo || null,
      digitalSignature: branding?.digitalSignature || null,
      prescriptionFooter: branding?.prescriptionFooter || null,
      accentColor: branding?.accentColor || "#ffffff",
      clinicNameFontSize: branding?.clinicNameFontSize,
      clinicNameFontStyle: branding?.clinicNameFontStyle,
      subClinicNameFontSize: branding?.subClinicNameFontSize,
      subClinicNameFontStyle: branding?.subClinicNameFontStyle,
      taglineFontSize: branding?.taglineFontSize,
      taglineFontStyle: branding?.taglineFontStyle,
      doctorNameFontSize: branding?.doctorNameFontSize,
      doctorNameFontStyle: branding?.doctorNameFontStyle,
      monogramSize: branding?.monogramSize,
      showQrCode: branding?.showQrCode ?? true,
      templatePreset: branding?.templatePreset,
    },
  };
}

export function normalizePrescriptionData(rx: any): NormalizedPrescriptionData {
  const tenant = rx.tenant || {};
  const doctor = rx.doctor || {};
  const patient = rx.patient || {};
  const isBlankPreview = Boolean(rx?.isBlankPreview);

  const isDemo =
    tenant.accountStatus === "demo" ||
    tenant.accountStatus === "pending_approval" ||
    doctor.accountStatus === "demo" ||
    doctor.accountStatus === "pending_approval";

  const letterheadBackgroundColor = resolveLetterheadBackgroundColor(
    doctor.prescriptionColor || tenant.accentColor
  );
  const clinicName = tenant.clinicName || tenant.name || "Homeopathy Clinic";
  const subClinicName = tenant.subClinicName || "";
  const clinicNameFontSize = clampClinicFontSize(tenant.clinicNameFontSize);
  const subClinicNameFontSize = clampSubClinicFontSize(tenant.subClinicNameFontSize);

  const clinicTheme: NormalizedClinicTheme = {
    clinicName,
    tagline: tenant.tagline || "Gentle. Natural. Effective.",
    doctorName: formatClinicalDoctorName(
      doctor.name || tenant.doctorName || "Homeopathic Doctor"
    ),
    credentials: doctor.qualification || tenant.credentials || "",
    regNo: doctor.registrationNumber || tenant.regNo || "",
    phone: doctor.phone || tenant.phone || "",
    email: tenant.email || "",
    website: tenant.website || "",
    address: tenant.address || "",
    logoUrl:
      typeof tenant.logo === "string" && tenant.logo.trim().length > 0
        ? tenant.logo.trim()
        : "",
    digitalSignature:
      typeof tenant.digitalSignature === "string" &&
      tenant.digitalSignature.trim().length > 0
        ? tenant.digitalSignature.trim()
        : "",
    accentColor: letterheadBackgroundColor,
    footerQuote:
      tenant.prescriptionFooter ||
      "Gentle • Permanent • Holistic Homeopathic Cure",
    timings: tenant.timings || "",
    clinicNameFontSize,
    clinicNameFontStyle: tenant.clinicNameFontStyle || "serif",
    subClinicName,
    subClinicNameFontSize,
    subClinicNameFontStyle: tenant.subClinicNameFontStyle || "serif",
    taglineFontSize: clampTaglineFontSize(tenant.taglineFontSize),
    taglineFontStyle: tenant.taglineFontStyle || "serif",
    monogramSize: clampMonogramSize(tenant.monogramSize),
    doctorNameFontSize: clampDoctorFontSize(tenant.doctorNameFontSize),
    doctorNameFontStyle: tenant.doctorNameFontStyle || "serif",
    clinicTitleLines: splitClinicTitleLines(clinicName, subClinicName),
    clinicFontFamily: resolveHeaderFontFamily(tenant.clinicNameFontStyle || "serif"),
    subClinicFontFamily: resolveHeaderFontFamily(tenant.subClinicNameFontStyle || "serif"),
    taglineFontFamily: resolveHeaderFontFamily(tenant.taglineFontStyle || "serif"),
    doctorFontFamily: resolveHeaderFontFamily(tenant.doctorNameFontStyle || "serif"),
    isClinicUrdu: isUrduHeaderFontStyle(tenant.clinicNameFontStyle || "serif"),
    isSubClinicUrdu: isUrduHeaderFontStyle(tenant.subClinicNameFontStyle || "serif"),
    isTaglineUrdu: isUrduHeaderFontStyle(tenant.taglineFontStyle || "serif"),
    isDoctorUrdu: isUrduHeaderFontStyle(tenant.doctorNameFontStyle || "serif"),
    clinicSecondaryFontSize: subClinicName
      ? subClinicNameFontSize
      : clampSubClinicFontSize(Math.round(clinicNameFontSize * 0.68)),
  };

  const allItems: any[] = isBlankPreview
    ? [
        {
          id: "blank-item-1",
          isBlank: true,
          medicineName: "",
          potency: "",
          form: "",
          dose: "",
          frequency: "",
          duration: "",
          instructions: "",
        },
      ]
    : Array.isArray(rx.items) && rx.items.length > 0
    ? rx.items
    : [];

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

  const complaintLines = rx.chiefComplaint
    ? String(rx.chiefComplaint)
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
    : [];

  const symptomLines = rx.symptoms
    ? String(rx.symptoms)
        .split(/[\n•|]+/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
    : [];

  const clinicalNotesText =
    typeof rx.clinicalNotes === "string" ? rx.clinicalNotes.trim() : "";

  const rawAdvice = rx.generalInstructions
    ? String(rx.generalInstructions)
        .split("\n")
        .filter((l) => l.trim().length > 0)
        .map((l) =>
          l
            .replace(/گولیاں ننگے ہاتھ نہ لگائیں/g, "گولیوں کو ننگے ہاتھ نہ لگائیں")
            .replace(/زبان پر چوسیں/g, "زبان پر رکھ کے چوسیں")
        )
    : [];

  const aggravatingFactors = Array.isArray(rx.aggravatingFactors)
    ? rx.aggravatingFactors
    : [];
  const relievingFactors = Array.isArray(rx.relievingFactors)
    ? rx.relievingFactors
    : [];
  const investigations = Array.isArray(rx.investigations)
    ? rx.investigations
    : [];

  const agePart =
    patient.age !== null && patient.age !== undefined && patient.age !== ""
      ? `${patient.age} Yrs`
      : "—";
  const genderPart = patient.gender || "—";

  return {
    tenant,
    doctor,
    patient,
    isDemo,
    isBlankPreview,
    clinicTheme,
    allItems,
    pages,
    complaintLines: isBlankPreview ? [] : complaintLines,
    symptomLines: isBlankPreview ? [] : symptomLines,
    clinicalNotesText: isBlankPreview ? "" : clinicalNotesText,
    rawAdvice: isBlankPreview ? [] : rawAdvice,
    aggravatingFactors: isBlankPreview ? [] : aggravatingFactors,
    relievingFactors: isBlankPreview ? [] : relievingFactors,
    investigations: isBlankPreview ? [] : investigations,
    formattedDate: isBlankPreview ? "__________________" : formatDate(rx.prescriptionDate),
    patientName: isBlankPreview ? "__________________" : patient.name || "—",
    patientAgeGender: isBlankPreview ? "__________________" : `${agePart} / ${genderPart}`,
    patientPhone: isBlankPreview ? "__________________" : patient.phone || patient.whatsapp || "—",
    patientMrNumber: isBlankPreview ? "__________________" : patient.patientNumber || "",
  };
}

export function DemoWatermark({
  clinicName,
}: {
  clinicName: string;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-[0.06] print:opacity-[0.10] select-none rotate-[-26deg]">
      <div className="text-center space-y-1">
        <span className="text-4xl sm:text-6xl font-black tracking-widest text-slate-900 uppercase border-4 border-slate-900 px-8 py-2 rounded-3xl block">
          DEMO TRIAL LETTERHEAD
        </span>
        <span className="text-xs sm:text-sm font-bold tracking-widest text-slate-900 uppercase block">
          {clinicName} • EVALUATION COPY
        </span>
      </div>
    </div>
  );
}

export function SignatureBlock({
  doctorName,
  digitalSignature,
  accentClass = "text-slate-900",
  subtitleClass = "text-slate-500",
  monochrome = false,
}: {
  doctorName: string;
  digitalSignature?: string;
  accentClass?: string;
  subtitleClass?: string;
  monochrome?: boolean;
}) {
  return (
    <div className="flex flex-col items-end text-right space-y-1 shrink-0">
      {digitalSignature ? (
        <div className="h-10 max-w-[180px] flex items-center justify-end">
          <img
            src={digitalSignature}
            alt="Doctor Digital Signature"
            className="max-h-full w-auto object-contain"
          />
        </div>
      ) : (
        <div className="pt-1 select-none text-right">
          <span
            className={`font-signature text-[21px] leading-none tracking-normal ${
              monochrome ? "text-slate-900" : "text-[#0b46b5]"
            }`}
          >
            {doctorName}
          </span>
        </div>
      )}
      <div className="border-t border-slate-400 pt-0.5 min-w-[140px] text-right">
        <p className={`text-[9.5px] font-bold leading-tight ${accentClass}`}>
          Dr. {doctorName}
        </p>
        <p className={`text-[7.5px] uppercase tracking-wider font-semibold ${subtitleClass}`}>
          Homeopathic Physician
        </p>
      </div>
    </div>
  );
}

export function BilingualTextLine({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const isUrdu = containsUrdu(text);
  return (
    <span
      dir={isUrdu ? "rtl" : "ltr"}
      style={{ unicodeBidi: "plaintext" }}
      className={`${isUrdu ? "urdu-text text-right leading-[1.85]" : "text-left"} ${className}`}
    >
      {text}
    </span>
  );
}
