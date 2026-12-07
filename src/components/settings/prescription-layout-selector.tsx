"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutTemplate, Check, CheckCircle2, Save, Eye, Palette } from "lucide-react";
import {
  PRESCRIPTION_LAYOUTS,
  type PrescriptionLayoutId,
} from "@/components/prescription-templates/template-presets";
import { A4PreviewStage } from "@/components/prescription-templates/a4-preview-stage";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import {
  LETTERHEAD_COLOR_PALETTE,
  resolveLetterheadBackgroundColor,
} from "@/lib/letterhead-colors";
import { updateDoctorPrescriptionLayout } from "@/app/actions/clinic";

interface PreviewBrandingInput {
  name?: string;
  qualification?: string;
  registrationNumber?: string;
  clinicName?: string;
  subClinicName?: string;
  tagline?: string;
  address?: string;
  phone?: string;
  timings?: string;
  logo?: string;
  digitalSignature?: string;
  prescriptionFooter?: string;
  accentColor?: string;
  clinicNameFontSize?: number;
  clinicNameFontStyle?: string;
  subClinicNameFontSize?: number;
  subClinicNameFontStyle?: string;
  taglineFontSize?: number;
  taglineFontStyle?: string;
  doctorNameFontSize?: number;
  doctorNameFontStyle?: string;
  monogramSize?: number;
  showQrCode?: boolean;
}

interface PrescriptionLayoutSelectorProps {
  initialLayout: PrescriptionLayoutId;
  doctorLayout: PrescriptionLayoutId | null;
  clinicDefaultLayout: PrescriptionLayoutId;
  onLayoutSaved?: (layoutId: PrescriptionLayoutId) => void;
  previewBranding?: PreviewBrandingInput;
  initialColor?: string;
  onColorChange?: (hex: string) => void;
}

export function PrescriptionLayoutSelector({
  initialLayout,
  doctorLayout,
  clinicDefaultLayout,
  onLayoutSaved,
  previewBranding,
  initialColor,
  onColorChange,
}: PrescriptionLayoutSelectorProps) {
  const router = useRouter();
  const [selectedLayout, setSelectedLayout] = useState<PrescriptionLayoutId>(initialLayout);
  const [savedDoctorLayout, setSavedDoctorLayout] = useState<PrescriptionLayoutId | null>(
    doctorLayout
  );
  const [selectedColor, setSelectedColor] = useState<string>(() =>
    resolveLetterheadBackgroundColor(initialColor || previewBranding?.accentColor)
  );
  const [savedColor, setSavedColor] = useState<string>(() =>
    resolveLetterheadBackgroundColor(initialColor || previewBranding?.accentColor)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const showColorColumn = Boolean(onColorChange || initialColor);
  const effectiveSaved = savedDoctorLayout || clinicDefaultLayout || "classic-blue";
  const hasUnsavedLayout = selectedLayout !== effectiveSaved || savedDoctorLayout === null;
  const hasUnsavedColor = showColorColumn && selectedColor !== savedColor;
  const hasUnsavedChange = hasUnsavedLayout || hasUnsavedColor;

  const handleSave = async () => {
    setIsSaving(true);
    setStatus(null);
    try {
      const res = await updateDoctorPrescriptionLayout(
        selectedLayout,
        undefined,
        showColorColumn ? selectedColor : undefined
      );
      setSavedDoctorLayout(res.prescriptionLayout);
      if (showColorColumn) {
        setSavedColor(selectedColor);
      }
      onLayoutSaved?.(res.prescriptionLayout);
      router.refresh();
      const chosen = PRESCRIPTION_LAYOUTS.find((l) => l.id === res.prescriptionLayout);
      setStatus({
        type: "success",
        message: `Saved "${chosen?.name || res.prescriptionLayout}"${
          showColorColumn ? " & background color" : ""
        } permanently.`,
      });
    } catch (err: any) {
      setStatus({
        type: "error",
        message: err?.message || "Failed to save prescription layout preference.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const activeBackgroundColor = resolveLetterheadBackgroundColor(
    showColorColumn ? selectedColor : previewBranding?.accentColor
  );

  const samplePreviewRx = useMemo(
    () => ({
      id: "layout-preview",
      prescriptionNumber: "RX-2026-0001",
      prescriptionDate: new Date().toISOString(),
      chiefComplaint: "Headache\nFatigue",
      generalInstructions:
        "تیز خوشبو سے پرہیز (الائچی، پودینہ، کچا پیاز، لہسن، کافی)\nگولیوں کو ننگے ہاتھ نہ لگائیں (ڈھکن کے ذریعے منہ میں ڈالیں)",
      aggravatingFactors: [{ name: "Empty stomach" }],
      relievingFactors: [{ name: "After eating" }],
      investigations: [{ name: "CBC" }],
      items: [
        {
          medicineName: "Nux Vomica",
          potency: "30C",
          form: "Globules / میٹھی گولیاں",
          dose: "4 pills",
          frequency: "Once daily (OD)",
          duration: "7 days",
          instructions: "After meals (30 mins after)",
        },
        {
          medicineName: "Carbo Vegetabilis",
          potency: "30C",
          form: "Globules / میٹھی گولیاں",
          dose: "4 pills",
          frequency: "Once daily (OD)",
          duration: "7 days",
          instructions: "After meals (30 mins after)",
        },
      ],
      patient: {
        name: "Fatima",
        age: 35,
        gender: "Female",
        patientNumber: "PAT-2026-0001",
      },
      doctor: {
        name: previewBranding?.name || "Dr. Noor Ul Qamar",
        qualification: previewBranding?.qualification || "D.H.M.S, R.H.M.P",
        registrationNumber: previewBranding?.registrationNumber || "156453",
        digitalSignature: previewBranding?.digitalSignature || null,
        doctorNameFontSize: previewBranding?.doctorNameFontSize,
        doctorNameFontStyle: previewBranding?.doctorNameFontStyle,
      },
      tenant: {
        name: previewBranding?.clinicName || "HomeoRx Clinic",
        clinicName: previewBranding?.clinicName || "HomeoRx Clinic",
        subClinicName: previewBranding?.subClinicName || null,
        tagline: previewBranding?.tagline || "Classical Homeopathic Health Care & Research",
        address: previewBranding?.address || "Lahore, Pakistan",
        phone: previewBranding?.phone || "0300-0000000",
        timings: previewBranding?.timings || "Mon - Sat: 6:00 PM - 10:00 PM",
        logo: previewBranding?.logo || null,
        digitalSignature: previewBranding?.digitalSignature || null,
        prescriptionFooter: previewBranding?.prescriptionFooter || null,
        accentColor: activeBackgroundColor,
        clinicNameFontSize: previewBranding?.clinicNameFontSize,
        clinicNameFontStyle: previewBranding?.clinicNameFontStyle,
        subClinicNameFontSize: previewBranding?.subClinicNameFontSize,
        subClinicNameFontStyle: previewBranding?.subClinicNameFontStyle,
        taglineFontSize: previewBranding?.taglineFontSize,
        taglineFontStyle: previewBranding?.taglineFontStyle,
        doctorNameFontSize: previewBranding?.doctorNameFontSize,
        doctorNameFontStyle: previewBranding?.doctorNameFontStyle,
        monogramSize: previewBranding?.monogramSize,
        showQrCode: previewBranding?.showQrCode ?? true,
        templatePreset: selectedLayout,
      },
    }),
    [previewBranding, selectedLayout, activeBackgroundColor]
  );

  return (
    <Card className="border-indigo-200 shadow-sm">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <LayoutTemplate className="h-4.5 w-4.5 text-indigo-600" />
            <span>Prescription Layout &amp; Background Color</span>
          </CardTitle>
          <CardDescription>
            Select a layout and letterhead color below. Preview updates live and saves permanently for your prescriptions.
          </CardDescription>
        </div>

        <Badge variant="default" className="text-[11px] bg-indigo-50 text-indigo-800 border-indigo-200 shrink-0 w-fit">
          {savedDoctorLayout
            ? "Doctor Preference Active"
            : `Clinic Default (Layout ${
                PRESCRIPTION_LAYOUTS.find((l) => l.id === clinicDefaultLayout)?.number ?? 1
              })`}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Compact 1-Line Layout Bar + Save Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESCRIPTION_LAYOUTS.map((layout) => {
              const isSelected = selectedLayout === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => {
                    setSelectedLayout(layout.id);
                    setStatus(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  }`}
                  title={layout.subtitle}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/60 shrink-0"
                    style={{ backgroundColor: layout.swatchPrimary }}
                  />
                  <span>
                    {layout.number}. {layout.shortName}
                  </span>
                  {isSelected && <Check className="h-3 w-3 shrink-0" />}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChange}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 px-3.5 shrink-0"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            {isSaving ? "Saving..." : showColorColumn ? "Save Layout & Color" : "Save Layout"}
          </Button>
        </div>

        {status && (
          <div
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              status.type === "success" ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{status.message}</span>
          </div>
        )}

        {/* Live Original A4 Preview + Vertical Color Selector Side-by-Side */}
        <div className="flex flex-col lg:flex-row items-start gap-4">
          {/* Left / Main: Live A4 Preview */}
          <div className="flex-1 min-w-0 w-full space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Eye className="h-4 w-4 text-indigo-600" />
                <span>
                  Original A4 Preview —{" "}
                  {PRESCRIPTION_LAYOUTS.find((l) => l.id === selectedLayout)?.name}
                </span>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                Exact print output
              </span>
            </div>
            <div className="w-full max-w-[796px] rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm">
              <A4PreviewStage edgeToEdge={true} fitMobileViewport={true} zoomMode="fit-width">
                <PrescriptionRenderer
                  rx={samplePreviewRx}
                  preset={selectedLayout}
                  showVerification={previewBranding?.showQrCode ?? true}
                  fixedA4={true}
                />
              </A4PreviewStage>
            </div>
          </div>

          {/* Right: Vertical Background Color Column */}
          {showColorColumn && (
            <div className="w-full lg:w-52 shrink-0 rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 pb-1.5 border-b border-slate-200">
                <Palette className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>Background Color</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-1.5">
                {LETTERHEAD_COLOR_PALETTE.map((swatch) => {
                  const isColorSelected = selectedColor === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      aria-label={`Select ${swatch.name} (${swatch.hex})`}
                      aria-pressed={isColorSelected}
                      onClick={() => {
                        setSelectedColor(swatch.hex);
                        onColorChange?.(swatch.hex);
                        setStatus(null);
                      }}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                        isColorSelected
                          ? "border-[#1E50DE] bg-blue-50/70 ring-1 ring-[#1E50DE]/30 shadow-2xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full shrink-0 flex items-center justify-center border ${
                          isColorSelected ? "border-[#1E50DE]" : "border-slate-300"
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {isColorSelected && <Check className="h-3 w-3 text-slate-900" />}
                      </span>
                      <span className="text-[11px] font-bold text-slate-800 truncate">
                        {swatch.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
