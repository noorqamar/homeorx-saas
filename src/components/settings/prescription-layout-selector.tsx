"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutTemplate, Check, CheckCircle2, Save, Eye } from "lucide-react";
import {
  PRESCRIPTION_LAYOUTS,
  type PrescriptionLayoutId,
} from "@/components/prescription-templates/template-presets";
import { LayoutThumbnailPreview } from "@/components/prescription-templates/layout-thumbnail";
import { A4PreviewStage } from "@/components/prescription-templates/a4-preview-stage";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import { updateDoctorPrescriptionLayout } from "@/app/actions/clinic";

interface PreviewBrandingInput {
  name?: string;
  qualification?: string;
  registrationNumber?: string;
  clinicName?: string;
  tagline?: string;
  address?: string;
  phone?: string;
  timings?: string;
  logo?: string;
  digitalSignature?: string;
  prescriptionFooter?: string;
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
}

export function PrescriptionLayoutSelector({
  initialLayout,
  doctorLayout,
  clinicDefaultLayout,
  onLayoutSaved,
  previewBranding,
}: PrescriptionLayoutSelectorProps) {
  const router = useRouter();
  const [selectedLayout, setSelectedLayout] = useState<PrescriptionLayoutId>(initialLayout);
  const [savedDoctorLayout, setSavedDoctorLayout] = useState<PrescriptionLayoutId | null>(
    doctorLayout
  );
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const effectiveSaved = savedDoctorLayout || clinicDefaultLayout || "classic-blue";
  const hasUnsavedChange = selectedLayout !== effectiveSaved || savedDoctorLayout === null;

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
        tagline: previewBranding?.tagline || "Classical Homeopathic Health Care & Research",
        address: previewBranding?.address || "Lahore, Pakistan",
        phone: previewBranding?.phone || "0300-0000000",
        timings: previewBranding?.timings || "Mon - Sat: 6:00 PM - 10:00 PM",
        logo: previewBranding?.logo || null,
        digitalSignature: previewBranding?.digitalSignature || null,
        prescriptionFooter: previewBranding?.prescriptionFooter || null,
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
    [previewBranding, selectedLayout]
  );

  const handleSave = async () => {
    setIsSaving(true);
    setStatus(null);
    try {
      const res = await updateDoctorPrescriptionLayout(selectedLayout);
      setSavedDoctorLayout(res.prescriptionLayout);
      onLayoutSaved?.(res.prescriptionLayout);
      router.refresh();
      const chosen = PRESCRIPTION_LAYOUTS.find((l) => l.id === res.prescriptionLayout);
      setStatus({
        type: "success",
        message: `Saved "${chosen?.name || res.prescriptionLayout}" as your default Prescription Layout.`,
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

  return (
    <Card className="border-indigo-200 shadow-sm">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <LayoutTemplate className="h-4.5 w-4.5 text-indigo-600" />
            <span>Prescription Layout</span>
          </CardTitle>
          <CardDescription>
            Choose your preferred A4 prescription design. Your selection applies only to your own new prescriptions and preserves all previously issued prescriptions.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="default" className="text-[11px] bg-indigo-50 text-indigo-800 border-indigo-200">
            {savedDoctorLayout
              ? "Doctor Preference Active"
              : `Using Clinic Default (Layout ${
                  PRESCRIPTION_LAYOUTS.find((l) => l.id === clinicDefaultLayout)?.number ?? 1
                })`}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {PRESCRIPTION_LAYOUTS.map((layout) => {
            const isSelected = selectedLayout === layout.id;
            const isSaved = effectiveSaved === layout.id;

            return (
              <div
                key={layout.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedLayout(layout.id);
                  setStatus(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedLayout(layout.id);
                    setStatus(null);
                  }
                }}
                className={`group rounded-xl border-2 p-2.5 flex flex-col justify-between gap-2.5 cursor-pointer transition-all text-left ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-200 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                {/* Thumbnail Preview */}
                <div className="relative">
                  <LayoutThumbnailPreview layoutId={layout.id} />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-white text-[10px] font-bold">
                    #{layout.number}
                  </span>
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>

                {/* Metadata & Color Preview */}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-slate-900 leading-tight">
                      Layout {layout.number}
                    </p>
                    <div className="flex items-center gap-1 shrink-0" title="Color & Style Preview">
                      <span
                        className="h-3 w-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: layout.swatchPrimary }}
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: layout.swatchSecondary }}
                      />
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-indigo-950 leading-snug">
                    {layout.name}
                  </p>
                  <p className="text-[10.5px] text-slate-500 leading-snug line-clamp-2">
                    {layout.subtitle}
                  </p>
                </div>

                {/* Select Action */}
                <Button
                  type="button"
                  size="sm"
                  variant={isSelected ? "primary" : "outline"}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedLayout(layout.id);
                    setStatus(null);
                  }}
                  className={`w-full h-8 text-xs font-bold ${
                    isSelected
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                      : "border-slate-300 text-slate-700"
                  }`}
                >
                  {isSelected
                    ? isSaved
                      ? "Selected (Saved)"
                      : "Selected"
                    : "Select Layout"}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs">
            {status ? (
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  status.type === "success" ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {status.message}
              </span>
            ) : (
              <span className="text-slate-500">
                Selected:{" "}
                <strong className="text-slate-800">
                  {PRESCRIPTION_LAYOUTS.find((l) => l.id === selectedLayout)?.name}
                </strong>
              </span>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving || (!hasUnsavedChange && savedDoctorLayout === selectedLayout)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 shrink-0"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            {isSaving ? "Saving..." : "Save Prescription Layout"}
          </Button>
        </div>

        {/* Original Live A4 Prescription Preview for Selected Layout */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Eye className="h-4 w-4 text-indigo-600" />
              <span>
                Live Original A4 Preview —{" "}
                {PRESCRIPTION_LAYOUTS.find((l) => l.id === selectedLayout)?.name}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Actual A4 print output preview
            </span>
          </div>
          <div className="w-full max-w-[796px] mx-auto rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm">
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
      </CardContent>
    </Card>
  );
}
