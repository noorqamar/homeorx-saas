"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { updateClinicProfile } from "@/app/actions/clinic";
import { validateClinicAssetFile, type ClinicAssetType } from "@/lib/asset-validation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Building2,
  User,
  Save,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Printer,
  Trash2,
  Palette,
  Check,
  FileSignature,
  QrCode,
  Clock,
} from "lucide-react";
import {
  formatClinicalDoctorName,
  splitClinicTitleLines,
} from "@/components/prescription-templates/prescription-renderer";
import {
  normalizePrescriptionLayout,
  type PrescriptionLayoutId,
  type TemplatePresetId,
} from "@/components/prescription-templates/template-presets";
import { PrescriptionLayoutSelector } from "@/components/settings/prescription-layout-selector";
import {
  LETTERHEAD_COLOR_PALETTE,
  resolveLetterheadBackgroundColor,
} from "@/lib/letterhead-colors";
import {
  HEADER_FONT_STYLES,
  DEFAULT_CLINIC_NAME_FONT_SIZE,
  DEFAULT_SUB_CLINIC_NAME_FONT_SIZE,
  DEFAULT_TAGLINE_FONT_SIZE,
  DEFAULT_DOCTOR_NAME_FONT_SIZE,
  DEFAULT_MONOGRAM_SIZE,
  isUrduHeaderFontStyle,
  resolveHeaderFontFamily,
} from "@/lib/header-typography";

export function ClinicProfileClient({ initialData }: { initialData: any }) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: initialData.doctorName || "",
    qualification: initialData.qualification || "",
    registrationNumber: initialData.registrationNumber || "",
    clinicName: initialData.clinicName || "",
    tagline: initialData.tagline || "Holistic Homeopathic Health Care & Research",
    address: initialData.address || "",
    phone: initialData.phone || "",
    whatsapp: initialData.whatsapp || "",
    email: initialData.email || "",
    website: initialData.website || "",
    timings: initialData.timings || "Mon - Sat: 9:00 AM - 6:00 PM",
    prescriptionHeader: initialData.prescriptionHeader || "HOLISTIC HOMEOPATHIC CARE & CURE",
    prescriptionFooter:
      initialData.prescriptionFooter ||
      "Similia Similibus Curentur • Classical Homeopathy: Safe, Gentle & Permanent Cure",
    logo: initialData.logo || "",
    digitalSignature: initialData.digitalSignature || "",
    templatePreset: (initialData.templatePreset as TemplatePresetId) || "sage",
    showQrCode: initialData.showQrCode ?? true,
    accentColor: resolveLetterheadBackgroundColor(initialData.accentColor),
    clinicNameFontSize: initialData.clinicNameFontSize || DEFAULT_CLINIC_NAME_FONT_SIZE,
    clinicNameFontStyle: initialData.clinicNameFontStyle || "serif",
    subClinicName: initialData.subClinicName || "",
    subClinicNameFontSize: initialData.subClinicNameFontSize || DEFAULT_SUB_CLINIC_NAME_FONT_SIZE,
    subClinicNameFontStyle: initialData.subClinicNameFontStyle || "serif",
    taglineFontSize: initialData.taglineFontSize || DEFAULT_TAGLINE_FONT_SIZE,
    taglineFontStyle: initialData.taglineFontStyle || "serif",
    monogramSize: initialData.monogramSize || DEFAULT_MONOGRAM_SIZE,
    doctorNameFontSize: initialData.doctorNameFontSize || DEFAULT_DOCTOR_NAME_FONT_SIZE,
    doctorNameFontStyle: initialData.doctorNameFontStyle || "serif",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [signatureUploading, setSignatureUploading] = useState(false);
  const [logoStatus, setLogoStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [signatureStatus, setSignatureStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const signatureInputRef = useRef<HTMLInputElement | null>(null);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await updateClinicProfile(formData);
      router.refresh();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  const optimizeRasterClinicAsset = async (
    assetType: ClinicAssetType,
    file: File
  ): Promise<File> => {
    if (
      file.type === "image/svg+xml" ||
      file.size <= 80 * 1024 ||
      typeof window === "undefined"
    ) {
      return file;
    }

    return new Promise((resolve) => {
      const img = new window.Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const maxDim = assetType === "logo" ? 512 : 600;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const targetWidth = Math.max(1, Math.round(img.width * scale));
          const targetHeight = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
            return;
          }
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const quality = outMime === "image/jpeg" ? 0.85 : undefined;

          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl);
              if (!blob || blob.size >= file.size) {
                resolve(file);
                return;
              }
              const ext = outMime === "image/png" ? "png" : "jpg";
              resolve(new File([blob], `${assetType}.${ext}`, { type: outMime }));
            },
            outMime,
            quality
          );
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const uploadClinicAsset = async (
    assetType: ClinicAssetType,
    file: File | undefined,
    inputEl: HTMLInputElement
  ) => {
    inputEl.value = "";
    if (!file) return;

    const setUploading = assetType === "logo" ? setLogoUploading : setSignatureUploading;
    const setStatus = assetType === "logo" ? setLogoStatus : setSignatureStatus;
    const fieldKey = assetType === "logo" ? "logo" : "digitalSignature";
    const label = assetType === "logo" ? "Clinic logo" : "Digital signature";

    const validation = validateClinicAssetFile(assetType, file.type, file.size);
    if (!validation.valid) {
      setStatus({ type: "error", message: validation.error });
      return;
    }

    setUploading(true);
    setStatus(null);

    try {
      const optimizedFile = await optimizeRasterClinicAsset(assetType, file);
      const payload = new FormData();
      payload.append("assetType", assetType);
      payload.append("file", optimizedFile);

      const response = await fetch("/api/clinic/assets", {
        method: "POST",
        body: payload,
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result?.success || !result?.url) {
        setStatus({
          type: "error",
          message: result?.error || `Failed to save ${label.toLowerCase()}.`,
        });
        return;
      }

      setFormData((prev) => ({ ...prev, [fieldKey]: result.url as string }));
      setStatus({ type: "success", message: `${label} saved to clinic profile.` });
      window.dispatchEvent(new CustomEvent("homeorx:clinic-profile-updated"));
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        message: `Network error while uploading ${label.toLowerCase()}.`,
      });
    } finally {
      setUploading(false);
    }
  };

  const removeClinicAsset = async (assetType: ClinicAssetType) => {
    const setUploading = assetType === "logo" ? setLogoUploading : setSignatureUploading;
    const setStatus = assetType === "logo" ? setLogoStatus : setSignatureStatus;
    const fieldKey = assetType === "logo" ? "logo" : "digitalSignature";
    const label = assetType === "logo" ? "Clinic logo" : "Digital signature";

    setUploading(true);
    setStatus(null);

    try {
      const response = await fetch(`/api/clinic/assets?assetType=${assetType}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result?.success) {
        setStatus({
          type: "error",
          message: result?.error || `Failed to remove ${label.toLowerCase()}.`,
        });
        return;
      }

      setFormData((prev) => ({ ...prev, [fieldKey]: "" }));
      setStatus({ type: "success", message: `${label} removed.` });
      window.dispatchEvent(new CustomEvent("homeorx:clinic-profile-updated"));
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        message: `Network error while removing ${label.toLowerCase()}.`,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void uploadClinicAsset("logo", file, e.target);
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void uploadClinicAsset("signature", file, e.target);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Building2 className="h-6 w-6 text-emerald-600" />
          Clinic & Doctor Profile (کلینک سیٹنگز و برانڈنگ)
        </h1>
        <p className="text-sm text-slate-500">
          Configure clinical credentials, branding themes, digital signature, and prescription letterhead styling
        </p>
      </div>

      {/* PRESCRIPTION LAYOUT SELECTOR (DOCTOR-SPECIFIC PREFERENCE) */}
      <PrescriptionLayoutSelector
        initialLayout={normalizePrescriptionLayout(
          initialData.doctorPrescriptionLayout || initialData.templatePreset
        )}
        doctorLayout={
          initialData.doctorPrescriptionLayout
            ? normalizePrescriptionLayout(initialData.doctorPrescriptionLayout)
            : null
        }
        clinicDefaultLayout={normalizePrescriptionLayout(
          initialData.clinicDefaultLayout || initialData.templatePreset
        )}
        previewBranding={formData}
        onLayoutSaved={(layoutId: PrescriptionLayoutId) => {
          setFormData((prev) => ({ ...prev, templatePreset: layoutId }));
        }}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Clinic branding, template preset, and credentials saved successfully!</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. PRESCRIPTION LETTERHEAD BACKGROUND COLOR SELECTOR */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Palette className="h-5 w-5 text-indigo-600" />
              1. Prescription Letterhead Background Color
            </CardTitle>
            <CardDescription>
              Choose your preferred light background color for printed prescriptions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {LETTERHEAD_COLOR_PALETTE.map((swatch) => {
                const isSelected =
                  resolveLetterheadBackgroundColor(formData.accentColor) === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`Select ${swatch.name} (${swatch.hex})`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, accentColor: swatch.hex }))
                    }
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-2 transition-all cursor-pointer min-h-[38px] ${
                      isSelected
                        ? "border-[#1E50DE] bg-blue-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full shrink-0 flex items-center justify-center border transition-transform ${
                        isSelected
                          ? "border-[#1E50DE] ring-2 ring-[#1E50DE]/30 scale-105"
                          : "border-slate-300"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 text-slate-900" />}
                    </span>
                    <span className="text-xs font-bold text-slate-800 truncate">{swatch.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Live Tenant Letterhead Header Preview */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Live Letterhead Preview
              </span>
              <div
                className="rounded-xl border border-slate-300 p-4 sm:p-5 transition-colors shadow-xs"
                style={{
                  backgroundColor: resolveLetterheadBackgroundColor(formData.accentColor),
                }}
              >
                {(() => {
                  const clinicTitleLines = splitClinicTitleLines(
                    formData.clinicName || "Your Clinic Name",
                    formData.subClinicName
                  );
                  const clinicSecondaryFontSize = formData.subClinicName?.trim()
                    ? Number(formData.subClinicNameFontSize) || DEFAULT_SUB_CLINIC_NAME_FONT_SIZE
                    : Math.max(
                        10,
                        Math.round((Number(formData.clinicNameFontSize) || DEFAULT_CLINIC_NAME_FONT_SIZE) * 0.68)
                      );
                  const isClinicUrdu = isUrduHeaderFontStyle(formData.clinicNameFontStyle);
                  const isSubClinicUrdu = isUrduHeaderFontStyle(formData.subClinicNameFontStyle);
                  const isTaglineUrdu = isUrduHeaderFontStyle(formData.taglineFontStyle);
                  const isDoctorUrdu = isUrduHeaderFontStyle(formData.doctorNameFontStyle);
                  const monogramPx = Number(formData.monogramSize) || DEFAULT_MONOGRAM_SIZE;
                  return (
                    <div className="border-b-2 border-slate-800 pb-2.5 sm:pb-3">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-start gap-2.5 sm:gap-3">
                        {/* Left: Clinic Title (2-Line Hierarchy), Tagline & Timings */}
                        <div className="w-full sm:w-auto min-w-0 text-center sm:text-left pt-2.5">
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-black text-emerald-950 tracking-tight">
                              <span
                                dir="auto"
                                className={`block ${isClinicUrdu ? "leading-[1.85]" : "uppercase leading-tight"}`}
                                style={{
                                  fontFamily: resolveHeaderFontFamily(formData.clinicNameFontStyle),
                                  fontSize: `${formData.clinicNameFontSize}px`,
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
                                    fontFamily: resolveHeaderFontFamily(formData.subClinicNameFontStyle),
                                    fontSize: `${clinicSecondaryFontSize}px`,
                                  }}
                                >
                                  {clinicTitleLines.secondary}
                                </span>
                              )}
                            </div>
                            {formData.tagline && (
                              <p
                                dir="auto"
                                className={`text-slate-700 font-bold pt-0.5 ${
                                  isTaglineUrdu ? "leading-[1.85]" : "tracking-wide italic"
                                }`}
                                style={{
                                  fontFamily: resolveHeaderFontFamily(formData.taglineFontStyle),
                                  fontSize: `${formData.taglineFontSize}px`,
                                }}
                              >
                                {formData.tagline}
                              </p>
                            )}
                            {formData.timings && (
                              <div className="flex items-center justify-center sm:justify-start gap-1 text-[8.5px] sm:text-[9px] text-emerald-900 font-semibold pt-0.5">
                                <Clock className="h-3 w-3 text-emerald-700 shrink-0" />
                                <span>{formData.timings}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Center: Clinic Logo / Monogram */}
                        <div className="flex items-start justify-center justify-self-center shrink-0 -mt-1.5">
                          {formData.logo ? (
                            <img
                              src={formData.logo}
                              alt="Clinic Logo Preview"
                              style={{ width: `${monogramPx}px`, height: `${monogramPx}px` }}
                              className="object-contain shrink-0 max-w-full"
                            />
                          ) : (
                            <div
                              style={{ width: `${monogramPx}px`, height: `${monogramPx}px` }}
                              className="rounded-lg border border-dashed border-slate-300/80 flex items-center justify-center text-[10px] text-slate-400 shrink-0"
                              aria-label="No clinic logo uploaded"
                            >
                              No Logo
                            </div>
                          )}
                        </div>

                        {/* Right: Doctor Title & Credentials */}
                        <div className="flex items-center w-full sm:w-auto shrink-0 justify-center sm:justify-end justify-self-center sm:justify-self-end text-center sm:text-right border-t sm:border-t-0 border-slate-200 pt-2.5">
                          <div className="space-y-0.5 text-center sm:text-right">
                            <p className="text-[8px] sm:text-[8.5px] font-bold text-emerald-800 uppercase tracking-widest leading-tight text-center sm:text-left">
                              Homeopathic Doctor
                            </p>
                            <div
                              dir="auto"
                              className={`font-black text-slate-900 ${
                                isDoctorUrdu ? "leading-[1.85]" : "leading-tight"
                              }`}
                              style={{
                                fontFamily: resolveHeaderFontFamily(formData.doctorNameFontStyle),
                                fontSize: `${formData.doctorNameFontSize}px`,
                              }}
                            >
                              {formatClinicalDoctorName(formData.name)}
                            </div>
                            <div className="hidden sm:flex items-center w-full gap-1.5">
                              <div className="h-px bg-slate-400 flex-1" />
                              <span className="text-slate-500 text-[8px] shrink-0">❧</span>
                              <div className="h-px bg-slate-400 flex-1" />
                            </div>
                            {formData.qualification && (
                              <p className="text-[9px] sm:text-[10px] font-black text-slate-800 uppercase tracking-wider text-center sm:text-right">
                                {formData.qualification}
                              </p>
                            )}
                            {formData.registrationNumber && (
                              <p className="text-[8.5px] sm:text-[9px] text-slate-500 font-medium text-center sm:text-right">
                                Reg. No: <strong className="text-slate-700 font-mono">{formData.registrationNumber}</strong>
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Doctor Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <User className="h-5 w-5 text-emerald-600" />
              2. Practitioner / Doctor Credentials
            </CardTitle>
            <CardDescription>
              These details appear on your printed prescriptions and digital records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Doctor Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <Input
                label="Medical Qualifications"
                name="qualification"
                value={formData.qualification}
                onChange={handleChange}
                placeholder="e.g. MD (Hom), BHMS, Gold Medalist"
              />

              <Input
                label="Medical Registration No."
                name="registrationNumber"
                value={formData.registrationNumber}
                onChange={handleChange}
                placeholder="e.g. HOM-REG-2026-8942"
              />
            </div>
          </CardContent>
        </Card>

        {/* 3. Clinic Details & Branding Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-teal-600" />
              3. Clinic Details & Letterhead Branding
            </CardTitle>
            <CardDescription>
              Clinic address, phone numbers, and customizable letterhead logo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Clinic / Centre Name (First Title)"
                name="clinicName"
                value={formData.clinicName}
                onChange={handleChange}
                placeholder="e.g. Fazal-e-Noor"
                required
              />

              <Input
                label="Sub Clinic Name (Second Title)"
                name="subClinicName"
                value={formData.subClinicName}
                onChange={handleChange}
                placeholder="e.g. Homeopathic Clinic / Wellness Clinic"
              />

              <Input
                label="Clinic Tagline / Sub-heading"
                name="tagline"
                value={formData.tagline}
                onChange={handleChange}
                placeholder="e.g. Classical Homeopathic Health Care & Research"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Clinic Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
              />

              <Input
                label="WhatsApp Number"
                name="whatsapp"
                value={formData.whatsapp}
                onChange={handleChange}
              />

              <Input
                label="Official Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Clinic Physical Address"
                name="address"
                value={formData.address}
                onChange={handleChange}
              />

              <Input
                label="Clinic Timings"
                name="timings"
                value={formData.timings}
                onChange={handleChange}
                placeholder="e.g. Mon - Sat: 9:00 AM - 6:00 PM"
              />
            </div>

            {/* Clinic Logo Manager */}
            <div className="pt-3 border-t border-slate-100">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                Clinic Letterhead Logo (Isolated Asset)
              </label>

              <div className="flex items-center gap-6">
                <div className="h-20 w-36 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {formData.logo ? (
                    <img
                      src={formData.logo}
                      alt="Clinic Logo Preview"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <ImageIcon className="h-6 w-6 mx-auto mb-1 opacity-50" />
                      <span className="text-[10px]">No Logo</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    id="logo-file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={logoUploading}
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <ImageIcon className="h-4 w-4 mr-1.5" />
                      {logoUploading
                        ? "Uploading Logo..."
                        : formData.logo
                        ? "Replace Logo"
                        : "Upload New Logo"}
                    </Button>

                    {formData.logo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={logoUploading}
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => void removeClinicAsset("logo")}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    )}
                  </div>
                  {logoStatus && (
                    <p
                      role="status"
                      className={`text-xs font-medium flex items-center gap-1.5 ${
                        logoStatus.type === "error" ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {logoStatus.type === "error" ? (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{logoStatus.message}</span>
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    PNG, JPG or SVG. Max 2MB. Appears on the top of A4 prescription letterheads.
                  </p>
                </div>
              </div>
            </div>

            {/* Digital Doctor Signature */}
            <div className="pt-3 border-t border-slate-100">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                Digital Doctor Signature / Stamp (Section 6 Spec)
              </label>

              <div className="flex items-center gap-6">
                <div className="h-16 w-36 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {formData.digitalSignature ? (
                    <img
                      src={formData.digitalSignature}
                      alt="Signature Preview"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <FileSignature className="h-5 w-5 mx-auto mb-1 opacity-50" />
                      <span className="text-[10px]">No Signature</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    ref={signatureInputRef}
                    type="file"
                    id="sig-file"
                    accept="image/png,image/jpeg"
                    onChange={handleSignatureUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={signatureUploading}
                      onClick={() => signatureInputRef.current?.click()}
                    >
                      <FileSignature className="h-4 w-4 mr-1.5" />
                      {signatureUploading
                        ? "Uploading Signature..."
                        : formData.digitalSignature
                        ? "Replace Signature"
                        : "Upload Signature Image"}
                    </Button>

                    {formData.digitalSignature && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={signatureUploading}
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => void removeClinicAsset("signature")}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    )}
                  </div>
                  {signatureStatus && (
                    <p
                      role="status"
                      className={`text-xs font-medium flex items-center gap-1.5 ${
                        signatureStatus.type === "error" ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {signatureStatus.type === "error" ? (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{signatureStatus.message}</span>
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    PNG or JPG/JPEG (transparent PNG recommended). Max 2MB. Auto-applies to all issued prescriptions.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 4. Letterhead Header, Footer & Verification QR Code */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Printer className="h-5 w-5 text-indigo-600" />
              4. Prescription Footer Quotes & Security QR
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Editable Letterhead Header Typography */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Letterhead Header Typography (First Title, Second Title, Tagline, Doctor Name &amp; Monogram)
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Customize font sizes and styles (including Jameel Noori Nastaleeq Urdu &amp; English fonts) for every part of your A4 prescription header.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* First Title (Clinic / Centre Name) Controls */}
                <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      First Title (Clinic / Centre Name)
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      {formData.clinicNameFontSize}px
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Size (12px – 32px)
                    </label>
                    <input
                      type="range"
                      min={12}
                      max={32}
                      value={formData.clinicNameFontSize}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          clinicNameFontSize: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Style
                    </label>
                    <select
                      value={formData.clinicNameFontStyle}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          clinicNameFontStyle: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {HEADER_FONT_STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Second Title (Sub Clinic Name) Controls */}
                <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Second Title (Sub Clinic Name)
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      {formData.subClinicNameFontSize}px
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Size (10px – 26px)
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={26}
                      value={formData.subClinicNameFontSize}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          subClinicNameFontSize: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Style
                    </label>
                    <select
                      value={formData.subClinicNameFontStyle}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          subClinicNameFontStyle: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {HEADER_FONT_STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Clinic Tagline Controls */}
                <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Clinic Tagline / Sub-Heading
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      {formData.taglineFontSize}px
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Size (8px – 18px)
                    </label>
                    <input
                      type="range"
                      min={8}
                      max={18}
                      value={formData.taglineFontSize}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          taglineFontSize: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Style
                    </label>
                    <select
                      value={formData.taglineFontStyle}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          taglineFontStyle: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {HEADER_FONT_STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Doctor Name Controls */}
                <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Doctor Name</span>
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      {formData.doctorNameFontSize}px
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Size (14px – 34px)
                    </label>
                    <input
                      type="range"
                      min={14}
                      max={34}
                      value={formData.doctorNameFontSize}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          doctorNameFontSize: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Font Style
                    </label>
                    <select
                      value={formData.doctorNameFontStyle}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          doctorNameFontStyle: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {HEADER_FONT_STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Monogram / Logo Size Control */}
              <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Monogram / Clinic Logo Size
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-700">
                    {formData.monogramSize}px
                  </span>
                </div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Logo Size (64px – 160px)
                </label>
                <input
                  type="range"
                  min={64}
                  max={160}
                  value={formData.monogramSize}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      monogramSize: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              {/* Live Header Typography Preview */}
              {(() => {
                const previewTitles = splitClinicTitleLines(
                  formData.clinicName || "FAZAL-E-NOOR",
                  formData.subClinicName
                );
                const secSize = formData.subClinicName?.trim()
                  ? Number(formData.subClinicNameFontSize) || DEFAULT_SUB_CLINIC_NAME_FONT_SIZE
                  : Math.max(10, Math.round((Number(formData.clinicNameFontSize) || DEFAULT_CLINIC_NAME_FONT_SIZE) * 0.68));
                return (
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div
                        dir="auto"
                        className={`font-black text-emerald-950 ${
                          isUrduHeaderFontStyle(formData.clinicNameFontStyle)
                            ? "leading-[1.85]"
                            : "uppercase leading-tight"
                        }`}
                        style={{
                          fontFamily: resolveHeaderFontFamily(formData.clinicNameFontStyle),
                          fontSize: `${formData.clinicNameFontSize}px`,
                        }}
                      >
                        {previewTitles.primary}
                      </div>
                      {previewTitles.secondary && (
                        <div
                          dir="auto"
                          className={`font-extrabold text-emerald-900 mt-0.5 ${
                            isUrduHeaderFontStyle(formData.subClinicNameFontStyle)
                              ? "leading-[1.85]"
                              : "uppercase tracking-wider leading-tight"
                          }`}
                          style={{
                            fontFamily: resolveHeaderFontFamily(formData.subClinicNameFontStyle),
                            fontSize: `${secSize}px`,
                          }}
                        >
                          {previewTitles.secondary}
                        </div>
                      )}
                      {formData.tagline && (
                        <div
                          dir="auto"
                          className={`text-slate-600 font-bold mt-0.5 ${
                            isUrduHeaderFontStyle(formData.taglineFontStyle)
                              ? "leading-[1.85]"
                              : "italic"
                          }`}
                          style={{
                            fontFamily: resolveHeaderFontFamily(formData.taglineFontStyle),
                            fontSize: `${formData.taglineFontSize}px`,
                          }}
                        >
                          {formData.tagline}
                        </div>
                      )}
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-800 block">
                        Homeopathic Doctor
                      </span>
                      <div
                        dir="auto"
                        className={`font-black text-slate-900 ${
                          isUrduHeaderFontStyle(formData.doctorNameFontStyle)
                            ? "leading-[1.85]"
                            : "leading-tight"
                        }`}
                        style={{
                          fontFamily: resolveHeaderFontFamily(formData.doctorNameFontStyle),
                          fontSize: `${formData.doctorNameFontSize}px`,
                        }}
                      >
                        {formatClinicalDoctorName(formData.name)}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Prescription Bottom Footer Quote / Clinic Motto
              </label>
              <input
                type="text"
                name="prescriptionFooter"
                value={formData.prescriptionFooter}
                onChange={handleChange}
                placeholder="e.g. Similia Similibus Curentur • Classical Homeopathy"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="showQrCode"
                checked={formData.showQrCode}
                onChange={(e) => setFormData((prev) => ({ ...prev, showQrCode: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="showQrCode" className="text-xs font-medium text-slate-800 cursor-pointer">
                Show Security & EMR Verification Badge on Printed Prescriptions
              </label>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isLoading}
            className="px-8 font-bold shadow-sm bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Clinic Profile Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
