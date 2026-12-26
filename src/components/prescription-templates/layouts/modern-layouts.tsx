"use client";

import React from "react";
import {
  Leaf,
  Clock,
  Phone,
  MapPin,
  Mail,
  User,
  Calendar,
  TrendingUp,
  CheckCircle2,
  FlaskConical,
  ClipboardList,
  Stethoscope,
  Sparkles,
} from "lucide-react";
import { MedicineBottle } from "../medicine-bottle";
import { getPrescriptionThemeTokens, resolveBackgroundThemePalette } from "../theme-tokens";
import { PrescriptionVerificationBadge } from "../qr-code";
import {
  BilingualTextLine,
  DemoWatermark,
  SignatureBlock,
  parseBilingual,
  type NormalizedPrescriptionData,
} from "./shared";

interface LayoutProps {
  rx: any;
  data: NormalizedPrescriptionData;
  showVerification: boolean;
  fixedA4: boolean;
}

function getPageContainerClass(fixedA4: boolean, extra = "") {
  return fixedA4
    ? `w-[794px] min-h-[1123px] mx-auto px-9 pt-4 pb-5 shadow-2xl print:shadow-none print:px-[10mm] print:pt-[4.5mm] print:pb-[6mm] print:m-0 print:w-[210mm] print:min-h-[295mm] print:max-h-[296mm] print:overflow-hidden flex flex-col justify-between rounded-none print:border-0 a4-print-sheet a4-page relative ${extra}`
    : `w-full max-w-[950px] mx-auto p-3 sm:px-9 sm:pt-4 sm:pb-5 shadow-2xl print:shadow-none print:px-[10mm] print:pt-[4.5mm] print:pb-[6mm] print:m-0 print:w-[210mm] flex flex-col justify-between rounded-2xl print:rounded-none print:border-0 a4-print-sheet a4-page transition-all relative overflow-hidden min-h-0 sm:min-h-[260mm] print:min-h-[295mm] print:max-h-[296mm] ${extra}`;
}

/* ============================================================================
 * LAYOUT 2 — ELEGANT GREEN (Botanical Emerald Banner & Herbal Table)
 * ============================================================================ */
export function ElegantGreenLayout({
  rx,
  data,
  showVerification,
  fixedA4,
}: LayoutProps) {
  const { clinicTheme, pages, allItems } = data;
  const logoSize = Math.min(clinicTheme.monogramSize, 88);
  const tokens = getPrescriptionThemeTokens("elegant-green");
  const bgTheme = resolveBackgroundThemePalette(clinicTheme.accentColor);

  return (
    <div className="space-y-6 print:space-y-0">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const pageOffset = pageIdx === 0 ? 0 : 5 + (pageIdx - 1) * 6;

        return (
          <div
            key={pageIdx}
            style={{
              backgroundColor: clinicTheme.accentColor,
              borderColor: bgTheme?.border,
            }}
            className={getPageContainerClass(
              fixedA4,
              "bg-white border border-emerald-200 text-slate-900 font-sans"
            )}
          >
            {data.isDemo && <DemoWatermark clinicName={clinicTheme.clinicName} />}

            <div className="space-y-3 flex-1 flex flex-col justify-between relative z-20">
              {/* Botanical Header Banner */}
              <div
                style={
                  bgTheme
                    ? {
                        background: `linear-gradient(to right, ${bgTheme.primary}, ${bgTheme.secondary})`,
                      }
                    : undefined
                }
                className="rounded-xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white px-5 py-3.5 relative overflow-hidden"
              >
                <Leaf className="h-20 w-20 text-emerald-400/10 absolute -right-3 -bottom-4 rotate-12 pointer-events-none" />
                <div className="flex items-center justify-between gap-4 relative z-10">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {clinicTheme.logoUrl && (
                      <div className={tokens.logoContainerClass}>
                        <img
                          src={clinicTheme.logoUrl}
                          alt={`${clinicTheme.clinicName} Logo`}
                          style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
                          className="object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1
                        dir="auto"
                        className="font-bold tracking-tight leading-tight text-white"
                        style={{
                          fontFamily: clinicTheme.clinicFontFamily,
                          fontSize: `${Math.min(clinicTheme.clinicNameFontSize + 1, 26)}px`,
                        }}
                      >
                        {clinicTheme.clinicTitleLines.primary}
                        {clinicTheme.clinicTitleLines.secondary && (
                          <span className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mt-0.5">
                            {clinicTheme.clinicTitleLines.secondary}
                          </span>
                        )}
                      </h1>
                      <p
                        dir="auto"
                        className="text-emerald-100/90 text-[10.5px] italic mt-0.5"
                        style={{ fontFamily: clinicTheme.taglineFontFamily }}
                      >
                        {clinicTheme.tagline}
                      </p>
                      {(clinicTheme.timings || clinicTheme.email || clinicTheme.address) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[8.5px] text-emerald-100 mt-1">
                          {clinicTheme.timings && (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-200 min-w-0">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              <span className="break-words">{clinicTheme.timings}</span>
                            </span>
                          )}
                          {clinicTheme.email && (
                            <span className="inline-flex items-center gap-1 min-w-0">
                              <Mail className="h-2.5 w-2.5 shrink-0" />
                              <span className="break-all">{clinicTheme.email}</span>
                            </span>
                          )}
                          {clinicTheme.address && (
                            <span className="inline-flex items-center gap-1 min-w-0">
                              <MapPin className="h-2.5 w-2.5 shrink-0" />
                              <span className="break-words">{clinicTheme.address}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 bg-white/10 backdrop-blur-xs border border-emerald-400/30 rounded-lg px-3 py-2">
                    <p className="text-[8px] uppercase tracking-widest text-emerald-200 font-bold text-left">
                      Homeopathic Doctor
                    </p>
                    <p
                      className="text-base font-bold text-white leading-tight"
                      style={{ fontFamily: clinicTheme.doctorFontFamily }}
                    >
                      Dr. {clinicTheme.doctorName}
                    </p>
                    {clinicTheme.credentials && (
                      <p className="text-[9.5px] text-emerald-100 font-medium mt-0.5">
                        {clinicTheme.credentials}
                      </p>
                    )}
                    {clinicTheme.regNo && (
                      <p className="text-[8.5px] text-emerald-200 font-mono">
                        Reg: {clinicTheme.regNo}
                      </p>
                    )}
                    {pages.length > 1 && (
                      <p className="text-[8.5px] text-emerald-100 font-bold mt-0.5">
                        Page {pageIdx + 1} of {pages.length}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Horizontal Patient & Consultation Strip */}
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 px-3.5 py-2 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10.5px]">
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider text-emerald-700 font-bold block">
                    Patient Name
                  </span>
                  <strong className="text-slate-900 break-words">{data.patientName}</strong>
                </div>
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider text-emerald-700 font-bold block">
                    Age / Gender
                  </span>
                  <strong className="text-slate-800">{data.patientAgeGender}</strong>
                </div>
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider text-emerald-700 font-bold block">
                    Mobile
                  </span>
                  <strong className="text-slate-800 font-mono">{data.patientPhone}</strong>
                </div>
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider text-emerald-700 font-bold block">
                    MR / PAT No.
                  </span>
                  <strong className="text-slate-800 font-mono">
                    {data.patientMrNumber || "—"}
                  </strong>
                </div>
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider text-emerald-700 font-bold block">
                    Date
                  </span>
                  <strong className="text-slate-800">{data.formattedDate}</strong>
                </div>
              </div>

              {isFirstPage && (
                <div className="grid grid-cols-12 gap-2.5">
                  {/* Left: Complaints, Diagnosis, Symptoms */}
                  <div className="col-span-7 rounded-lg border-l-4 border-l-emerald-700 border border-emerald-200/80 bg-white p-2.5 space-y-1.5 text-[10px]">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-800 block">
                        Chief Complaints
                      </span>
                      {data.isBlankPreview ? (
                        <div className="mt-1 space-y-1.5">
                          <div className="border-b border-dashed border-slate-300 h-3" />
                          <div className="border-b border-dashed border-slate-300 h-3 w-4/5" />
                        </div>
                      ) : data.complaintLines.length > 0 ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                          {data.complaintLines.map((line, i) => (
                            <span key={i} className="inline-flex items-center gap-1 font-medium text-slate-800">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                              <BilingualTextLine text={line} />
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">None recorded</span>
                      )}
                    </div>
                    {data.clinicalNotesText && (
                      <div className="pt-1 border-t border-emerald-100">
                        <span className="text-[8.5px] font-bold uppercase tracking-wider text-emerald-800">
                          Clinical Diagnosis / Notes:{" "}
                        </span>
                        <BilingualTextLine text={data.clinicalNotesText} className="text-slate-700" />
                      </div>
                    )}
                    {data.symptomLines.length > 0 && (
                      <div className="pt-1 border-t border-emerald-100">
                        <span className="text-[8.5px] font-bold uppercase tracking-wider text-emerald-800">
                          Symptoms &amp; Modalities:{" "}
                        </span>
                        <span className="text-slate-700">{data.symptomLines.join(" • ")}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Aggravating & Relieving */}
                  <div className="col-span-5 rounded-lg border border-emerald-200/80 bg-emerald-50/30 p-2.5 space-y-1.5 text-[9.5px]">
                    <div>
                      <span className="text-[8.5px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1">
                        <TrendingUp className="h-2.5 w-2.5" /> Aggravating Factors
                      </span>
                      <p className="text-slate-700 mt-0.5">
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-300 w-24 align-bottom">&nbsp;</span>
                        ) : data.aggravatingFactors.length > 0 ? (
                          data.aggravatingFactors.map((f) => f.name).join(", ")
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                    <div className="pt-1 border-t border-emerald-200/60">
                      <span className="text-[8.5px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="h-2.5 w-2.5" /> Relieving Factors
                      </span>
                      <p className="text-slate-700 mt-0.5">
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-300 w-24 align-bottom">&nbsp;</span>
                        ) : data.relievingFactors.length > 0 ? (
                          data.relievingFactors.map((f) => f.name).join(", ")
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Botanical Rx Section */}
              <div className="rounded-xl border border-emerald-300 bg-white overflow-hidden flex-1 flex flex-col">
                <div className="bg-emerald-800 text-white px-4 py-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                  <span className="flex items-center gap-2">
                    <span className="font-serif text-base text-emerald-200">℞</span>
                    <span>Homeopathic Prescription</span>
                  </span>
                  {!data.isBlankPreview && (
                    <span className="text-[9.5px] font-normal text-emerald-100 normal-case">
                      {allItems.length} {allItems.length === 1 ? "Remedy" : "Remedies"}
                    </span>
                  )}
                </div>

                <div className="divide-y divide-emerald-100 p-3 space-y-2 flex-1">
                  {pageItems.map((item: any, idx: number) => {
                    const num = pageOffset + idx + 1;
                    if (item.isBlank || data.isBlankPreview) {
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-3 break-inside-avoid ${
                            idx > 0 ? "pt-2" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center justify-center h-5 w-5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                                {num}
                              </span>
                              <span className="inline-block border-b border-dashed border-slate-300 w-44 h-4" />
                              <span className="inline-block border-b border-dashed border-slate-300 w-14 h-4" />
                            </div>
                            <div className="pl-7 text-[10.5px] text-slate-700 flex flex-wrap gap-x-4 gap-y-0.5">
                              <span>
                                <strong className="text-emerald-900">Dose:</strong>{" "}
                                <span className="inline-block border-b border-dashed border-slate-300 w-24">&nbsp;</span>
                              </span>
                              <span>
                                <strong className="text-emerald-900">Freq:</strong>{" "}
                                <span className="inline-block border-b border-dashed border-slate-300 w-24">&nbsp;</span>
                              </span>
                            </div>
                            <p className="pl-7 text-[9.5px] text-slate-600">
                              Advice:{" "}
                              <span className="inline-block border-b border-dashed border-slate-300 w-52">&nbsp;</span>
                            </p>
                          </div>
                        </div>
                      );
                    }
                    const dose = parseBilingual(item.dose);
                    const freq = parseBilingual(item.frequency);
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between gap-3 break-inside-avoid ${
                          idx > 0 ? "pt-2" : ""
                        }`}
                      >
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                              {num}
                            </span>
                            <h3 className="text-[15px] font-bold text-emerald-950 font-clinical-serif break-words">
                              {item.medicineName}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-bold shrink-0">
                              {item.potency}
                            </span>
                            {item.duration && (
                              <span className="text-[9.5px] text-emerald-800 font-semibold">
                                • {item.duration}
                              </span>
                            )}
                          </div>
                          <div className="pl-7 text-[10.5px] text-slate-700 flex flex-wrap gap-x-4 gap-y-0.5">
                            <span>
                              <strong className="text-emerald-900">Dose:</strong> {dose.en}
                            </span>
                            <span>
                              <strong className="text-emerald-900">Freq:</strong> {freq.en}
                            </span>
                          </div>
                          {item.instructions && (
                            <p className="pl-7 text-[9.5px] text-slate-600 italic">
                              Advice: {item.instructions}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          <MedicineBottle
                            medicineName={item.medicineName}
                            abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                            potency={item.potency}
                            form={item.form}
                            index={pageOffset + idx}
                            size={pageItems.length >= 4 ? "xs" : "sm"}
                            variant={item.variant || item.bottleVariant}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Investigations & Clinical Advice */}
              {isFirstPage && data.isBlankPreview && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  <div className="col-span-5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1 mb-1">
                      <FlaskConical className="h-3 w-3" /> Recommended Investigations
                    </span>
                    <div className="border-b border-dashed border-slate-300 h-3" />
                  </div>
                  <div className="col-span-7 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 block mb-1">
                      Clinical Advice &amp; Instructions
                    </span>
                    <div className="space-y-1">
                      <div className="border-b border-dashed border-slate-300 h-3" />
                      <div className="border-b border-dashed border-slate-300 h-3 w-4/5" />
                    </div>
                  </div>
                </div>
              )}
              {isFirstPage && !data.isBlankPreview && (data.investigations.length > 0 || data.rawAdvice.length > 0) && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  {data.investigations.length > 0 && (
                    <div
                      className={`${
                        data.rawAdvice.length > 0 ? "col-span-5" : "col-span-12"
                      } rounded-lg border border-emerald-200 bg-emerald-50/40 p-2`}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1 mb-0.5">
                        <FlaskConical className="h-3 w-3" /> Recommended Investigations
                      </span>
                      <ul className="list-disc list-inside text-slate-800 space-y-0.5">
                        {data.investigations.map((inv, i) => (
                          <li key={i}>
                            {inv.name}
                            {inv.notes ? ` (${inv.notes})` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {data.rawAdvice.length > 0 && (
                    <div
                      className={`${
                        data.investigations.length > 0 ? "col-span-7" : "col-span-12"
                      } rounded-lg border border-emerald-200 bg-white p-2`}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1 mb-0.5">
                        <ClipboardList className="h-3 w-3" /> General Advice &amp; Instructions
                      </span>
                      <ul className="space-y-0.5 text-slate-800">
                        {data.rawAdvice.map((line, i) => (
                          <li key={i}>
                            <BilingualTextLine text={line} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Botanical Footer */}
              <div className="border-t-2 border-emerald-700 pt-2 mt-auto space-y-1.5">
                <div className="flex items-end justify-between gap-3">
                  <div className="text-[8.5px] text-slate-600 max-w-md space-y-0.5">
                    <p className="font-semibold text-emerald-900">{clinicTheme.footerQuote}</p>
                    <p>
                      Store remedies away from strong odors &amp; direct sunlight. Not for acute emergency use.
                    </p>
                  </div>
                  <div className="flex items-end gap-3">
                    {showVerification && (
                      <PrescriptionVerificationBadge
                        rxNumber={rx.prescriptionNumber || "RX"}
                        prescriptionId={rx.id || "preview"}
                      />
                    )}
                    <SignatureBlock
                      doctorName={clinicTheme.doctorName}
                      digitalSignature={clinicTheme.digitalSignature}
                      accentClass="text-emerald-950"
                      subtitleClass="text-emerald-700"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[8.5px] text-emerald-900 font-medium bg-emerald-50 px-3 py-1 rounded-md">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-2.5 w-2.5" /> {clinicTheme.phone || "—"}
                    {clinicTheme.email ? ` • ${clinicTheme.email}` : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-2.5 w-2.5" /> {clinicTheme.address || "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * LAYOUT 3 — MODERN PURPLE (Contemporary Split Header & Bento Cards)
 * ============================================================================ */
export function ModernPurpleLayout({
  rx,
  data,
  showVerification,
  fixedA4,
}: LayoutProps) {
  const { clinicTheme, pages, allItems } = data;
  const logoSize = Math.min(clinicTheme.monogramSize, 82);
  const tokens = getPrescriptionThemeTokens("modern-purple");
  const bgTheme = resolveBackgroundThemePalette(clinicTheme.accentColor);

  return (
    <div className="space-y-6 print:space-y-0">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const pageOffset = pageIdx === 0 ? 0 : 5 + (pageIdx - 1) * 6;

        return (
          <div
            key={pageIdx}
            style={{
              backgroundColor: clinicTheme.accentColor,
              borderColor: bgTheme?.border,
            }}
            className={getPageContainerClass(
              fixedA4,
              "bg-white border border-violet-200 text-slate-900 font-sans"
            )}
          >
            {data.isDemo && <DemoWatermark clinicName={clinicTheme.clinicName} />}

            <div className="space-y-3 flex-1 flex flex-col justify-between relative z-20">
              {/* Asymmetric Split Header */}
              <div
                style={{ borderColor: bgTheme?.border }}
                className="flex items-stretch justify-between gap-3 pb-3 border-b-2 border-violet-200"
              >
                <div
                  style={{ borderColor: bgTheme?.primary }}
                  className="flex items-center gap-3 border-l-4 border-violet-700 pl-3 min-w-0 flex-1"
                >
                  {clinicTheme.logoUrl && (
                    <div className={tokens.logoContainerClass}>
                      <img
                        src={clinicTheme.logoUrl}
                        alt={`${clinicTheme.clinicName} Logo`}
                        style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
                        className="object-contain shrink-0"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h1
                      dir="auto"
                      className="font-extrabold text-violet-950 tracking-tight leading-tight"
                      style={{
                        fontFamily: clinicTheme.clinicFontFamily,
                        fontSize: `${Math.min(clinicTheme.clinicNameFontSize, 25)}px`,
                        color: bgTheme?.primary,
                      }}
                    >
                      {clinicTheme.clinicTitleLines.primary}
                    </h1>
                    {clinicTheme.clinicTitleLines.secondary && (
                      <p
                        className="text-[11px] font-bold text-violet-700 uppercase tracking-wider"
                        style={{ color: bgTheme?.secondary }}
                      >
                        {clinicTheme.clinicTitleLines.secondary}
                      </p>
                    )}
                    <p
                      dir="auto"
                      className="text-[10px] text-slate-600 mt-0.5"
                      style={{ fontFamily: clinicTheme.taglineFontFamily }}
                    >
                      {clinicTheme.tagline}
                    </p>
                    {(clinicTheme.timings || clinicTheme.email || clinicTheme.address) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[8.5px] text-slate-600 mt-0.5">
                        {clinicTheme.timings && (
                          <span
                            className="inline-flex items-center gap-1 text-violet-700 font-semibold min-w-0"
                            style={{ color: bgTheme?.secondary }}
                          >
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span className="break-words">{clinicTheme.timings}</span>
                          </span>
                        )}
                        {clinicTheme.email && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <Mail
                              className="h-2.5 w-2.5 text-violet-600 shrink-0"
                              style={{ color: bgTheme?.secondary }}
                            />
                            <span className="break-all">{clinicTheme.email}</span>
                          </span>
                        )}
                        {clinicTheme.address && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin
                              className="h-2.5 w-2.5 text-violet-600 shrink-0"
                              style={{ color: bgTheme?.secondary }}
                            />
                            <span className="break-words">{clinicTheme.address}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={bgTheme ? { backgroundColor: bgTheme.primary } : undefined}
                  className="rounded-xl bg-violet-900 text-white px-4 py-2.5 flex flex-col justify-center text-right shrink-0 shadow-xs"
                >
                  <span
                    style={bgTheme ? { color: bgTheme.lightText } : undefined}
                    className="text-[8px] uppercase tracking-widest text-violet-200 font-bold text-left"
                  >
                    Homeopathic Doctor
                  </span>
                  <span
                    className="text-base font-bold leading-tight"
                    style={{ fontFamily: clinicTheme.doctorFontFamily }}
                  >
                    Dr. {clinicTheme.doctorName}
                  </span>
                  {clinicTheme.credentials && (
                    <span className="text-[9px] text-violet-100 mt-0.5">
                      {clinicTheme.credentials}
                    </span>
                  )}
                  {clinicTheme.regNo && (
                    <span className="text-[8.5px] text-violet-200 font-mono">
                      Reg: {clinicTheme.regNo}
                    </span>
                  )}
                  {pages.length > 1 && (
                    <span className="text-[8.5px] text-amber-200 font-bold mt-0.5">
                      Page {pageIdx + 1} / {pages.length}
                    </span>
                  )}
                </div>
              </div>

              {/* 3-Tile Patient Bento Grid */}
              <div className="grid grid-cols-3 gap-2 text-[10px]">
                <div
                  style={bgTheme ? { backgroundColor: bgTheme.softBg, borderColor: bgTheme.border } : undefined}
                  className="rounded-xl bg-violet-50/80 border border-violet-200 px-3 py-2"
                >
                  <span
                    style={bgTheme ? { color: bgTheme.secondary } : undefined}
                    className="text-[8px] uppercase tracking-wider font-bold text-violet-700 flex items-center gap-1"
                  >
                    <User className="h-2.5 w-2.5" /> Patient
                  </span>
                  <p className="font-bold text-slate-900 text-xs break-words mt-0.5">
                    {data.patientName}
                  </p>
                </div>
                <div
                  style={bgTheme ? { backgroundColor: bgTheme.softBg, borderColor: bgTheme.border } : undefined}
                  className="rounded-xl bg-violet-50/80 border border-violet-200 px-3 py-2"
                >
                  <span
                    style={bgTheme ? { color: bgTheme.secondary } : undefined}
                    className="text-[8px] uppercase tracking-wider font-bold text-violet-700 flex items-center gap-1"
                  >
                    <Phone className="h-2.5 w-2.5" /> Demographics &amp; Contact
                  </span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {data.patientAgeGender} • <span className="font-mono">{data.patientPhone}</span>
                  </p>
                </div>
                <div
                  style={bgTheme ? { backgroundColor: bgTheme.softBg, borderColor: bgTheme.border } : undefined}
                  className="rounded-xl bg-violet-50/80 border border-violet-200 px-3 py-2"
                >
                  <span
                    style={bgTheme ? { color: bgTheme.secondary } : undefined}
                    className="text-[8px] uppercase tracking-wider font-bold text-violet-700 flex items-center gap-1"
                  >
                    <Calendar className="h-2.5 w-2.5" /> Date &amp; MR No.
                  </span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {data.formattedDate}
                    {data.patientMrNumber ? ` • ${data.patientMrNumber}` : ""}
                  </p>
                </div>
              </div>

              {/* Clinical Assessment Card */}
              {isFirstPage && (
                <div
                  style={bgTheme ? { borderColor: bgTheme.border } : undefined}
                  className="rounded-xl border border-violet-200 bg-white p-3 space-y-2 text-[10px]"
                >
                  <div
                    style={bgTheme ? { color: bgTheme.primary } : undefined}
                    className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-violet-900"
                  >
                    <Stethoscope
                      style={bgTheme ? { color: bgTheme.secondary } : undefined}
                      className="h-3.5 w-3.5 text-violet-600"
                    />
                    <span>Clinical Assessment</span>
                  </div>
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-7 space-y-1">
                      <div>
                        <span className="font-bold text-slate-700">Chief Complaints: </span>
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-300 w-44 align-bottom">&nbsp;</span>
                        ) : data.complaintLines.length > 0 ? (
                          <span className="text-slate-900 font-medium">
                            {data.complaintLines.map((c, idx) => (
                              <React.Fragment key={idx}>
                                {idx > 0 && " • "}
                                <BilingualTextLine text={c} />
                              </React.Fragment>
                            ))}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">None recorded</span>
                        )}
                      </div>
                      {data.clinicalNotesText && (
                        <div>
                          <span className="font-bold text-slate-700">Diagnosis / Notes: </span>
                          <BilingualTextLine text={data.clinicalNotesText} className="text-slate-700" />
                        </div>
                      )}
                      {data.symptomLines.length > 0 && (
                        <div>
                          <span className="font-bold text-slate-700">Symptoms: </span>
                          <span className="text-slate-700">{data.symptomLines.join(" • ")}</span>
                        </div>
                      )}
                    </div>
                    <div className="col-span-5 space-y-1 border-l border-violet-100 pl-3 text-[9.5px]">
                      <div>
                        <span className="font-bold text-rose-700">Aggravating: </span>
                        <span className="text-slate-700">
                          {data.isBlankPreview ? (
                            <span className="inline-block border-b border-dashed border-slate-300 w-24 align-bottom">&nbsp;</span>
                          ) : data.aggravatingFactors.length > 0 ? (
                            data.aggravatingFactors.map((f) => f.name).join(", ")
                          ) : (
                            "—"
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-700">Relieving: </span>
                        <span className="text-slate-700">
                          {data.isBlankPreview ? (
                            <span className="inline-block border-b border-dashed border-slate-300 w-24 align-bottom">&nbsp;</span>
                          ) : data.relievingFactors.length > 0 ? (
                            data.relievingFactors.map((f) => f.name).join(", ")
                          ) : (
                            "—"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modern Medicine Cards */}
              <div className="space-y-2 flex-1">
                <div className="flex items-center justify-between px-1">
                  <span
                    style={bgTheme ? { color: bgTheme.primary } : undefined}
                    className="text-xs font-extrabold uppercase tracking-wider text-violet-900 flex items-center gap-1.5"
                  >
                    <span
                      style={bgTheme ? { backgroundColor: bgTheme.primary } : undefined}
                      className="h-5 w-5 rounded-md bg-violet-700 text-white inline-flex items-center justify-center font-serif text-sm"
                    >
                      ℞
                    </span>
                    Prescribed Remedies
                  </span>
                  {!data.isBlankPreview && (
                    <span
                      style={bgTheme ? { color: bgTheme.secondary } : undefined}
                      className="text-[9.5px] font-semibold text-violet-700"
                    >
                      {allItems.length} {allItems.length === 1 ? "Medicine" : "Medicines"}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {pageItems.map((item: any, idx: number) => {
                    const num = pageOffset + idx + 1;
                    if (item.isBlank || data.isBlankPreview) {
                      return (
                        <div
                          key={idx}
                          style={bgTheme ? { borderColor: bgTheme.border } : undefined}
                          className="rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 shadow-2xs flex items-center justify-between gap-3 break-inside-avoid"
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span
                                style={bgTheme ? { color: bgTheme.secondary } : undefined}
                                className="text-[10px] font-extrabold text-violet-700"
                              >
                                #{num}
                              </span>
                              <span className="inline-block border-b border-dashed border-slate-300 w-44 h-4" />
                              <span className="inline-block border-b border-dashed border-slate-300 w-14 h-4" />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[9.5px] text-slate-700">
                              <span>
                                Dose: <span className="inline-block border-b border-dashed border-slate-300 w-20">&nbsp;</span>
                              </span>
                              <span>
                                Freq: <span className="inline-block border-b border-dashed border-slate-300 w-20">&nbsp;</span>
                              </span>
                              <span>
                                Duration: <span className="inline-block border-b border-dashed border-slate-300 w-16">&nbsp;</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    const dose = parseBilingual(item.dose);
                    const freq = parseBilingual(item.frequency);
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 shadow-2xs flex items-center justify-between gap-3 break-inside-avoid"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className="text-[10px] font-extrabold text-violet-700">
                              #{num}
                            </span>
                            <h3 className="text-[15px] font-bold text-slate-900 font-clinical-serif break-words">
                              {item.medicineName}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-900 border border-violet-300 text-[10px] font-bold shrink-0">
                              {item.potency}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[9.5px]">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-medium">
                              Dose: {dose.en}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-medium">
                              Freq: {freq.en}
                            </span>
                            {item.duration && (
                              <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-900 font-semibold">
                                Duration: {item.duration}
                              </span>
                            )}
                          </div>
                          {item.instructions && (
                            <p className="text-[9.5px] text-slate-600 italic">
                              {item.instructions}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          <MedicineBottle
                            medicineName={item.medicineName}
                            abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                            potency={item.potency}
                            form={item.form}
                            index={pageOffset + idx}
                            size={pageItems.length >= 4 ? "xs" : "sm"}
                            variant={item.variant || item.bottleVariant}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Investigations & Instructions */}
              {isFirstPage && data.isBlankPreview && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  <div className="col-span-5 rounded-xl bg-violet-50/60 border border-violet-200 p-2.5">
                    <span className="font-bold text-violet-900 uppercase tracking-wider text-[8.5px] block mb-1">
                      Investigations
                    </span>
                    <div className="border-b border-dashed border-slate-300 h-3" />
                  </div>
                  <div className="col-span-7 rounded-xl bg-violet-50/60 border border-violet-200 p-2.5">
                    <span className="font-bold text-violet-900 uppercase tracking-wider text-[8.5px] block mb-1">
                      Clinical Instructions
                    </span>
                    <div className="space-y-1">
                      <div className="border-b border-dashed border-slate-300 h-3" />
                      <div className="border-b border-dashed border-slate-300 h-3 w-4/5" />
                    </div>
                  </div>
                </div>
              )}
              {isFirstPage && !data.isBlankPreview && (data.investigations.length > 0 || data.rawAdvice.length > 0) && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  {data.investigations.length > 0 && (
                    <div
                      className={`${
                        data.rawAdvice.length > 0 ? "col-span-5" : "col-span-12"
                      } rounded-xl bg-violet-50/60 border border-violet-200 p-2.5`}
                    >
                      <span className="font-bold text-violet-900 uppercase tracking-wider text-[8.5px] block mb-0.5">
                        Investigations
                      </span>
                      <ul className="list-disc list-inside text-slate-800 space-y-0.5">
                        {data.investigations.map((inv, i) => (
                          <li key={i}>
                            {inv.name}
                            {inv.notes ? ` — ${inv.notes}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {data.rawAdvice.length > 0 && (
                    <div
                      className={`${
                        data.investigations.length > 0 ? "col-span-7" : "col-span-12"
                      } rounded-xl bg-slate-50 border border-slate-200 p-2.5`}
                    >
                      <span className="font-bold text-violet-900 uppercase tracking-wider text-[8.5px] block mb-0.5">
                        Advice &amp; Care Instructions
                      </span>
                      <ul className="space-y-0.5 text-slate-800">
                        {data.rawAdvice.map((line, i) => (
                          <li key={i}>
                            <BilingualTextLine text={line} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Modern Purple Footer */}
              <div className="border-t-2 border-violet-200 pt-2 mt-auto space-y-1.5">
                <div className="flex items-end justify-between gap-3">
                  <div className="text-[8.5px] text-slate-600 max-w-md space-y-0.5">
                    <p className="font-semibold text-violet-900">{clinicTheme.footerQuote}</p>
                    <p>
                      {clinicTheme.phone ? `Tel: ${clinicTheme.phone}` : ""}
                      {clinicTheme.address ? ` • ${clinicTheme.address}` : ""}
                    </p>
                  </div>
                  <div className="flex items-end gap-3">
                    {showVerification && (
                      <PrescriptionVerificationBadge
                        rxNumber={rx.prescriptionNumber || "RX"}
                        prescriptionId={rx.id || "preview"}
                      />
                    )}
                    <SignatureBlock
                      doctorName={clinicTheme.doctorName}
                      digitalSignature={clinicTheme.digitalSignature}
                      accentClass="text-violet-950"
                      subtitleClass="text-violet-700"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * LAYOUT 4 — LUXURY GOLD (Warm Ivory, Gold & Muted Maroon Heritage Frame)
 * ============================================================================ */
export function LuxuryGoldLayout({
  rx,
  data,
  showVerification,
  fixedA4,
}: LayoutProps) {
  const { clinicTheme, pages, allItems } = data;
  const logoSize = Math.min(clinicTheme.monogramSize, 78);
  const tokens = getPrescriptionThemeTokens("luxury-gold");

  return (
    <div className="space-y-6 print:space-y-0">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const pageOffset = pageIdx === 0 ? 0 : 5 + (pageIdx - 1) * 6;

        return (
          <div
            key={pageIdx}
            style={{ backgroundColor: clinicTheme.accentColor }}
            className={getPageContainerClass(
              fixedA4,
              "bg-[#fffdf7] border-4 border-double border-amber-700/80 text-stone-900 font-serif"
            )}
          >
            {data.isDemo && <DemoWatermark clinicName={clinicTheme.clinicName} />}

            <div className="space-y-3 flex-1 flex flex-col justify-between relative z-20">
              {/* Ceremonial Centered Crest & Letterhead */}
              <div className="border-b-2 border-amber-600/70 pb-3 text-center space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-left text-[9.5px] text-stone-700 flex-1 space-y-0.5 font-sans">
                    {clinicTheme.timings && (
                      <p className="flex items-center gap-1 text-amber-900 font-semibold">
                        <Clock className="h-3 w-3 shrink-0" /> {clinicTheme.timings}
                      </p>
                    )}
                    {clinicTheme.phone && (
                      <p className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-amber-800 shrink-0" /> {clinicTheme.phone}
                      </p>
                    )}
                    {clinicTheme.email && (
                      <p className="flex items-start gap-1">
                        <Mail className="h-3 w-3 text-amber-800 shrink-0 mt-0.5" />{" "}
                        <span className="break-all min-w-0">{clinicTheme.email}</span>
                      </p>
                    )}
                    {clinicTheme.address && (
                      <p className="flex items-start gap-1">
                        <MapPin className="h-3 w-3 text-amber-800 shrink-0 mt-0.5" />{" "}
                        <span className="break-words min-w-0">{clinicTheme.address}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-center shrink-0 px-2">
                    {clinicTheme.logoUrl && (
                      <div className={tokens.logoContainerClass}>
                        <img
                          src={clinicTheme.logoUrl}
                          alt={`${clinicTheme.clinicName} Logo`}
                          style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
                          className="object-contain"
                        />
                      </div>
                    )}
                    <h1
                      dir="auto"
                      className="font-bold text-red-950 tracking-wide leading-tight"
                      style={{
                        fontFamily: clinicTheme.clinicFontFamily,
                        fontSize: `${Math.min(clinicTheme.clinicNameFontSize + 1, 26)}px`,
                      }}
                    >
                      {clinicTheme.clinicTitleLines.primary}
                    </h1>
                    {clinicTheme.clinicTitleLines.secondary && (
                      <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-widest">
                        {clinicTheme.clinicTitleLines.secondary}
                      </span>
                    )}
                    <p
                      dir="auto"
                      className="text-[10px] text-stone-600 italic"
                      style={{ fontFamily: clinicTheme.taglineFontFamily }}
                    >
                      {clinicTheme.tagline}
                    </p>
                  </div>

                  <div className="text-right flex-1 space-y-0.5 font-sans">
                    <p className="text-[8px] uppercase tracking-widest text-amber-800 font-bold">
                      Consultant Physician
                    </p>
                    <p
                      className="text-base font-bold text-red-950 leading-tight"
                      style={{ fontFamily: clinicTheme.doctorFontFamily }}
                    >
                      Dr. {clinicTheme.doctorName}
                    </p>
                    {clinicTheme.credentials && (
                      <p className="text-[9.5px] text-stone-700 font-semibold">
                        {clinicTheme.credentials}
                      </p>
                    )}
                    {clinicTheme.regNo && (
                      <p className="text-[8.5px] text-stone-600 font-mono">
                        Reg. No: {clinicTheme.regNo}
                      </p>
                    )}
                    {pages.length > 1 && (
                      <p className="text-[8.5px] text-red-900 font-bold">
                        Page {pageIdx + 1} of {pages.length}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Ledger Patient Row */}
              <div className="border-y border-amber-500/70 bg-amber-50/40 px-3 py-1.5 flex flex-wrap items-center justify-between gap-3 text-[10.5px] font-sans">
                <span>
                  <strong className="text-red-950">Patient:</strong>{" "}
                  <span className="font-bold text-stone-900">{data.patientName}</span>
                </span>
                <span>
                  <strong className="text-red-950">Age/Sex:</strong> {data.patientAgeGender}
                </span>
                <span>
                  <strong className="text-red-950">Mobile:</strong>{" "}
                  <span className="font-mono">{data.patientPhone}</span>
                </span>
                {data.patientMrNumber && (
                  <span>
                    <strong className="text-red-950">MR#:</strong>{" "}
                    <span className="font-mono">{data.patientMrNumber}</span>
                  </span>
                )}
                <span>
                  <strong className="text-red-950">Date:</strong> {data.formattedDate}
                </span>
              </div>

              {/* Clinical Assessment */}
              {isFirstPage && (
                <div className="border border-amber-400/70 rounded-lg p-2.5 bg-white/80 space-y-1.5 text-[10px] font-sans">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-7 space-y-1">
                      <p>
                        <strong className="text-red-950 uppercase text-[9px] tracking-wider">
                          Chief Complaints:{" "}
                        </strong>
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-stone-300 w-44 align-bottom">&nbsp;</span>
                        ) : data.complaintLines.length > 0 ? (
                          data.complaintLines.map((c, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && " • "}
                              <BilingualTextLine text={c} className="text-stone-900 font-medium" />
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-stone-400 italic">None recorded</span>
                        )}
                      </p>
                      {data.clinicalNotesText && (
                        <p>
                          <strong className="text-red-950 uppercase text-[9px] tracking-wider">
                            Diagnosis / Notes:{" "}
                          </strong>
                          <BilingualTextLine text={data.clinicalNotesText} className="text-stone-700" />
                        </p>
                      )}
                      {data.symptomLines.length > 0 && (
                        <p>
                          <strong className="text-red-950 uppercase text-[9px] tracking-wider">
                            Symptoms &amp; Modalities:{" "}
                          </strong>
                          <span className="text-stone-700">{data.symptomLines.join(" • ")}</span>
                        </p>
                      )}
                    </div>
                    <div className="col-span-5 border-l border-amber-300/70 pl-3 space-y-1 text-[9.5px]">
                      <p>
                        <strong className="text-red-900">Aggravating: </strong>
                        <span className="text-stone-700">
                          {data.isBlankPreview ? (
                            <span className="inline-block border-b border-dashed border-stone-300 w-24 align-bottom">&nbsp;</span>
                          ) : data.aggravatingFactors.length > 0 ? (
                            data.aggravatingFactors.map((f) => f.name).join(", ")
                          ) : (
                            "—"
                          )}
                        </span>
                      </p>
                      <p>
                        <strong className="text-amber-900">Relieving: </strong>
                        <span className="text-stone-700">
                          {data.isBlankPreview ? (
                            <span className="inline-block border-b border-dashed border-stone-300 w-24 align-bottom">&nbsp;</span>
                          ) : data.relievingFactors.length > 0 ? (
                            data.relievingFactors.map((f) => f.name).join(", ")
                          ) : (
                            "—"
                          )}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Rx Section */}
              <div className="flex-1 flex flex-col border border-amber-500/70 rounded-lg bg-white/90 overflow-hidden">
                <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-900 text-amber-50 px-4 py-1.5 flex items-center justify-between text-xs font-bold tracking-wider">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>℞ PRESCRIPTION</span>
                  </span>
                  {!data.isBlankPreview && (
                    <span className="text-[9.5px] font-sans font-normal text-amber-200">
                      {allItems.length} {allItems.length === 1 ? "Remedy" : "Remedies"}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-amber-200/70 p-3.5 space-y-2.5 flex-1 font-sans">
                  {pageItems.map((item: any, idx: number) => {
                    const num = pageOffset + idx + 1;
                    if (item.isBlank || data.isBlankPreview) {
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-3 break-inside-avoid ${
                            idx > 0 ? "pt-2.5" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-amber-800">{num}.</span>
                              <span className="inline-block border-b border-dashed border-stone-300 w-44 h-4" />
                              <span className="inline-block border-b border-dashed border-stone-300 w-14 h-4" />
                            </div>
                            <p className="pl-4 text-[10.5px] text-stone-700">
                              <strong>Dose:</strong>{" "}
                              <span className="inline-block border-b border-dashed border-stone-300 w-24">&nbsp;</span>{" "}
                              &nbsp;|&nbsp; <strong>Frequency:</strong>{" "}
                              <span className="inline-block border-b border-dashed border-stone-300 w-24">&nbsp;</span>
                            </p>
                            <p className="pl-4 text-[9.5px] text-stone-600">
                              Instructions:{" "}
                              <span className="inline-block border-b border-dashed border-stone-300 w-52">&nbsp;</span>
                            </p>
                          </div>
                        </div>
                      );
                    }
                    const dose = parseBilingual(item.dose);
                    const freq = parseBilingual(item.frequency);
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between gap-3 break-inside-avoid ${
                          idx > 0 ? "pt-2.5" : ""
                        }`}
                      >
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className="text-[11px] font-bold text-amber-800">{num}.</span>
                            <h3 className="text-[15.5px] font-bold text-stone-900 font-serif break-words">
                              {item.medicineName}
                            </h3>
                            <span className="px-2 py-0.5 rounded-sm bg-amber-50 border border-amber-600/60 text-red-900 text-[10px] font-bold shrink-0">
                              {item.potency}
                            </span>
                            {item.duration && (
                              <span className="text-[9.5px] text-stone-600 font-medium">
                                ({item.duration})
                              </span>
                            )}
                          </div>
                          <p className="pl-4 text-[10.5px] text-stone-700">
                            <strong>Dose:</strong> {dose.en} &nbsp;|&nbsp;{" "}
                            <strong>Frequency:</strong> {freq.en}
                          </p>
                          {item.instructions && (
                            <p className="pl-4 text-[9.5px] text-stone-600 italic">
                              Instructions: {item.instructions}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          <MedicineBottle
                            medicineName={item.medicineName}
                            abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                            potency={item.potency}
                            form={item.form}
                            index={pageOffset + idx}
                            size={pageItems.length >= 4 ? "xs" : "sm"}
                            variant={item.variant || item.bottleVariant}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Investigations & Instructions */}
              {isFirstPage && data.isBlankPreview && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px] font-sans">
                  <div className="col-span-5 border border-amber-400/70 rounded-lg bg-white/80 p-2">
                    <span className="font-bold text-red-950 uppercase text-[8.5px] block mb-1">
                      Investigations
                    </span>
                    <div className="border-b border-dashed border-stone-300 h-3" />
                  </div>
                  <div className="col-span-7 border border-amber-400/70 rounded-lg bg-white/80 p-2">
                    <span className="font-bold text-red-950 uppercase text-[8.5px] block mb-1">
                      Clinical Instructions
                    </span>
                    <div className="space-y-1">
                      <div className="border-b border-dashed border-stone-300 h-3" />
                      <div className="border-b border-dashed border-stone-300 h-3 w-4/5" />
                    </div>
                  </div>
                </div>
              )}
              {isFirstPage && !data.isBlankPreview && (data.investigations.length > 0 || data.rawAdvice.length > 0) && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px] font-sans">
                  {data.investigations.length > 0 && (
                    <div
                      className={`${
                        data.rawAdvice.length > 0 ? "col-span-5" : "col-span-12"
                      } border border-amber-400/70 rounded-lg bg-white/80 p-2`}
                    >
                      <span className="font-bold text-red-950 uppercase text-[8.5px] block mb-0.5">
                        Investigations
                      </span>
                      <ul className="list-disc list-inside text-stone-800 space-y-0.5">
                        {data.investigations.map((inv, i) => (
                          <li key={i}>
                            {inv.name}
                            {inv.notes ? ` — ${inv.notes}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {data.rawAdvice.length > 0 && (
                    <div
                      className={`${
                        data.investigations.length > 0 ? "col-span-7" : "col-span-12"
                      } border border-amber-400/70 rounded-lg bg-white/80 p-2`}
                    >
                      <span className="font-bold text-red-950 uppercase text-[8.5px] block mb-0.5">
                        Dietary &amp; General Advice
                      </span>
                      <ul className="space-y-0.5 text-stone-800">
                        {data.rawAdvice.map((line, i) => (
                          <li key={i}>
                            <BilingualTextLine text={line} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Gold Footer */}
              <div className="border-t-2 border-amber-600/70 pt-2 mt-auto font-sans">
                <div className="flex items-end justify-between gap-3">
                  <div className="text-[8.5px] text-stone-600 max-w-md space-y-0.5">
                    <p className="font-semibold text-red-950">{clinicTheme.footerQuote}</p>
                    <p>{clinicTheme.address || ""}</p>
                  </div>
                  <div className="flex items-end gap-3">
                    {showVerification && (
                      <PrescriptionVerificationBadge
                        rxNumber={rx.prescriptionNumber || "RX"}
                        prescriptionId={rx.id || "preview"}
                      />
                    )}
                    <SignatureBlock
                      doctorName={clinicTheme.doctorName}
                      digitalSignature={clinicTheme.digitalSignature}
                      accentClass="text-red-950"
                      subtitleClass="text-amber-800"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * LAYOUT 5 — MINIMAL BLACK & WHITE (Economical Low-Ink Monochrome A4)
 * ============================================================================ */
export function MinimalBwLayout({
  rx,
  data,
  showVerification,
  fixedA4,
}: LayoutProps) {
  const { clinicTheme, pages, allItems } = data;
  const logoSize = Math.min(clinicTheme.monogramSize, 74);
  const tokens = getPrescriptionThemeTokens("minimal-bw");

  return (
    <div className="space-y-6 print:space-y-0">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const pageOffset = pageIdx === 0 ? 0 : 5 + (pageIdx - 1) * 6;

        return (
          <div
            key={pageIdx}
            style={{ backgroundColor: clinicTheme.accentColor }}
            className={getPageContainerClass(
              fixedA4,
              "bg-white border border-slate-900 text-black font-sans"
            )}
          >
            {data.isDemo && <DemoWatermark clinicName={clinicTheme.clinicName} />}

            <div className="space-y-3 flex-1 flex flex-col justify-between relative z-20">
              {/* Crisp Monochrome Typographic Header */}
              <div className="border-b-2 border-black pb-2.5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {clinicTheme.logoUrl && (
                    <div className={tokens.logoContainerClass}>
                      <img
                        src={clinicTheme.logoUrl}
                        alt={`${clinicTheme.clinicName} Logo`}
                        style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
                        className="object-contain shrink-0"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h1
                      dir="auto"
                      className="font-bold text-black tracking-tight leading-tight"
                      style={{
                        fontFamily: clinicTheme.clinicFontFamily,
                        fontSize: `${Math.min(clinicTheme.clinicNameFontSize, 24)}px`,
                      }}
                    >
                      {clinicTheme.clinicTitleLines.primary}
                      {clinicTheme.clinicTitleLines.secondary && (
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                          {clinicTheme.clinicTitleLines.secondary}
                        </span>
                      )}
                    </h1>
                    <p
                      dir="auto"
                      className="text-[10px] text-slate-700 mt-0.5"
                      style={{ fontFamily: clinicTheme.taglineFontFamily }}
                    >
                      {clinicTheme.tagline}
                    </p>
                    {(clinicTheme.timings || clinicTheme.email || clinicTheme.address) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[8.5px] text-slate-700 mt-0.5">
                        {clinicTheme.timings && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span className="break-words">{clinicTheme.timings}</span>
                          </span>
                        )}
                        {clinicTheme.email && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <Mail className="h-2.5 w-2.5 shrink-0" />
                            <span className="break-all">{clinicTheme.email}</span>
                          </span>
                        )}
                        {clinicTheme.address && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="h-2.5 w-2.5 shrink-0" />
                            <span className="break-words">{clinicTheme.address}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  <p className="text-[8px] uppercase tracking-widest font-bold text-slate-600 text-left">
                    Homeopathic Doctor
                  </p>
                  <p
                    className="text-base font-bold text-black leading-tight"
                    style={{ fontFamily: clinicTheme.doctorFontFamily }}
                  >
                    Dr. {clinicTheme.doctorName}
                  </p>
                  {clinicTheme.credentials && (
                    <p className="text-[9.5px] text-slate-800 font-semibold">
                      {clinicTheme.credentials}
                    </p>
                  )}
                  {clinicTheme.regNo && (
                    <p className="text-[8.5px] text-slate-700 font-mono">
                      Reg. No: {clinicTheme.regNo}
                    </p>
                  )}
                  {pages.length > 1 && (
                    <p className="text-[8.5px] font-bold text-black">
                      Page {pageIdx + 1} of {pages.length}
                    </p>
                  )}
                </div>
              </div>

              {/* Bordered Patient Info Grid (Zero Background Fill) */}
              <div className="border border-slate-400 px-3 py-2 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px]">
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-slate-600 block">
                    Patient
                  </span>
                  <strong className="text-black break-words">{data.patientName}</strong>
                </div>
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-slate-600 block">
                    Age / Gender
                  </span>
                  <strong className="text-black">{data.patientAgeGender}</strong>
                </div>
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-slate-600 block">
                    Mobile
                  </span>
                  <strong className="text-black font-mono">{data.patientPhone}</strong>
                </div>
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-slate-600 block">
                    MR / PAT No.
                  </span>
                  <strong className="text-black font-mono">
                    {data.patientMrNumber || "—"}
                  </strong>
                </div>
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-slate-600 block">
                    Date
                  </span>
                  <strong className="text-black">{data.formattedDate}</strong>
                </div>
              </div>

              {/* Clinical Assessment Block (Zero Fill) */}
              {isFirstPage && (
                <div className="border border-slate-400 p-2.5 space-y-1 text-[10px]">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-7 space-y-1">
                      <p>
                        <strong className="uppercase text-[9px] tracking-wider">
                          Chief Complaints:{" "}
                        </strong>
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-400 w-44 align-bottom">&nbsp;</span>
                        ) : data.complaintLines.length > 0 ? (
                          data.complaintLines.map((c, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && " • "}
                              <BilingualTextLine text={c} />
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-500 italic">None recorded</span>
                        )}
                      </p>
                      {data.clinicalNotesText && (
                        <p>
                          <strong className="uppercase text-[9px] tracking-wider">
                            Clinical Notes:{" "}
                          </strong>
                          <BilingualTextLine text={data.clinicalNotesText} />
                        </p>
                      )}
                      {data.symptomLines.length > 0 && (
                        <p>
                          <strong className="uppercase text-[9px] tracking-wider">
                            Symptoms &amp; Modalities:{" "}
                          </strong>
                          {data.symptomLines.join(" • ")}
                        </p>
                      )}
                    </div>
                    <div className="col-span-5 border-l border-slate-300 pl-3 space-y-1 text-[9.5px]">
                      <p>
                        <strong>Aggravating (&lt;): </strong>
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-400 w-24 align-bottom">&nbsp;</span>
                        ) : data.aggravatingFactors.length > 0 ? (
                          data.aggravatingFactors.map((f) => f.name).join(", ")
                        ) : (
                          "—"
                        )}
                      </p>
                      <p>
                        <strong>Relieving (&gt;): </strong>
                        {data.isBlankPreview ? (
                          <span className="inline-block border-b border-dashed border-slate-400 w-24 align-bottom">&nbsp;</span>
                        ) : data.relievingFactors.length > 0 ? (
                          data.relievingFactors.map((f) => f.name).join(", ")
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Monochrome Ruled Rx List */}
              <div className="flex-1 flex flex-col border-t-2 border-b border-black py-2">
                <div className="flex items-center justify-between border-b border-slate-400 pb-1 mb-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-black">
                    ℞ PRESCRIPTION
                  </span>
                  {!data.isBlankPreview && (
                    <span className="text-[9.5px] text-slate-700">
                      {allItems.length} {allItems.length === 1 ? "Remedy" : "Remedies"}
                    </span>
                  )}
                </div>

                <div className="divide-y divide-slate-300 space-y-2 flex-1">
                  {pageItems.map((item: any, idx: number) => {
                    const num = pageOffset + idx + 1;
                    if (item.isBlank || data.isBlankPreview) {
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-3 break-inside-avoid ${
                            idx > 0 ? "pt-2" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold">{num}.</span>
                              <span className="inline-block border-b border-dashed border-slate-400 w-44 h-4" />
                              <span className="inline-block border-b border-dashed border-slate-400 w-14 h-4" />
                            </div>
                            <p className="pl-4 text-[10.5px] text-slate-900">
                              <strong>Dose:</strong>{" "}
                              <span className="inline-block border-b border-dashed border-slate-400 w-24">&nbsp;</span>{" "}
                              &nbsp;|&nbsp; <strong>Freq:</strong>{" "}
                              <span className="inline-block border-b border-dashed border-slate-400 w-24">&nbsp;</span>
                            </p>
                            <p className="pl-4 text-[9.5px] text-slate-700">
                              Advice:{" "}
                              <span className="inline-block border-b border-dashed border-slate-400 w-52">&nbsp;</span>
                            </p>
                          </div>
                        </div>
                      );
                    }
                    const dose = parseBilingual(item.dose);
                    const freq = parseBilingual(item.frequency);
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between gap-3 break-inside-avoid ${
                          idx > 0 ? "pt-2" : ""
                        }`}
                      >
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className="text-[11px] font-bold">{num}.</span>
                            <h3 className="text-[15px] font-bold text-black break-words">
                              {item.medicineName}
                            </h3>
                            <span className="px-1.5 py-0.5 border border-black text-black text-[10px] font-bold shrink-0">
                              {item.potency}
                            </span>
                            {item.duration && (
                              <span className="text-[9.5px] text-slate-700">
                                • {item.duration}
                              </span>
                            )}
                          </div>
                          <p className="pl-4 text-[10.5px] text-slate-900">
                            <strong>Dose:</strong> {dose.en} &nbsp;|&nbsp;{" "}
                            <strong>Freq:</strong> {freq.en}
                          </p>
                          {item.instructions && (
                            <p className="pl-4 text-[9.5px] text-slate-700 italic">
                              Advice: {item.instructions}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 grayscale contrast-125">
                          <MedicineBottle
                            medicineName={item.medicineName}
                            abbreviation={item.medicine?.abbreviation ?? item.abbreviation ?? null}
                            potency={item.potency}
                            form={item.form}
                            index={pageOffset + idx}
                            size={pageItems.length >= 4 ? "xs" : "sm"}
                            variant={item.variant || item.bottleVariant}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Investigations & Instructions (Zero Fill) */}
              {isFirstPage && data.isBlankPreview && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  <div className="col-span-5 border border-slate-400 p-2">
                    <span className="font-bold uppercase text-[8.5px] block mb-1">
                      Investigations
                    </span>
                    <div className="border-b border-dashed border-slate-400 h-3" />
                  </div>
                  <div className="col-span-7 border border-slate-400 p-2">
                    <span className="font-bold uppercase text-[8.5px] block mb-1">
                      Clinical Instructions
                    </span>
                    <div className="space-y-1">
                      <div className="border-b border-dashed border-slate-400 h-3" />
                      <div className="border-b border-dashed border-slate-400 h-3 w-4/5" />
                    </div>
                  </div>
                </div>
              )}
              {isFirstPage && !data.isBlankPreview && (data.investigations.length > 0 || data.rawAdvice.length > 0) && (
                <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                  {data.investigations.length > 0 && (
                    <div
                      className={`${
                        data.rawAdvice.length > 0 ? "col-span-5" : "col-span-12"
                      } border border-slate-400 p-2`}
                    >
                      <span className="font-bold uppercase text-[8.5px] block mb-0.5">
                        Investigations
                      </span>
                      <ul className="list-disc list-inside space-y-0.5">
                        {data.investigations.map((inv, i) => (
                          <li key={i}>
                            {inv.name}
                            {inv.notes ? ` — ${inv.notes}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {data.rawAdvice.length > 0 && (
                    <div
                      className={`${
                        data.investigations.length > 0 ? "col-span-7" : "col-span-12"
                      } border border-slate-400 p-2`}
                    >
                      <span className="font-bold uppercase text-[8.5px] block mb-0.5">
                        Instructions
                      </span>
                      <ul className="space-y-0.5">
                        {data.rawAdvice.map((line, i) => (
                          <li key={i}>
                            <BilingualTextLine text={line} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Minimal Monochrome Footer */}
              <div className="border-t-2 border-black pt-2 mt-auto space-y-1">
                <div className="flex items-end justify-between gap-3">
                  <div className="text-[8.5px] text-slate-700 max-w-md space-y-0.5">
                    <p className="font-semibold text-black">{clinicTheme.footerQuote}</p>
                    <p>
                      {clinicTheme.phone ? `Tel: ${clinicTheme.phone}` : ""}
                      {clinicTheme.address ? ` • ${clinicTheme.address}` : ""}
                    </p>
                  </div>
                  <div className="flex items-end gap-3">
                    {showVerification && (
                      <PrescriptionVerificationBadge
                        rxNumber={rx.prescriptionNumber || "RX"}
                        prescriptionId={rx.id || "preview"}
                      />
                    )}
                    <SignatureBlock
                      doctorName={clinicTheme.doctorName}
                      digitalSignature={clinicTheme.digitalSignature}
                      accentClass="text-black"
                      subtitleClass="text-slate-600"
                      monochrome={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
