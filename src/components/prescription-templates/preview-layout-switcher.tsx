"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutTemplate, Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PRESCRIPTION_LAYOUTS,
  type PrescriptionLayoutId,
} from "./template-presets";
import { updateDoctorPrescriptionLayout } from "@/app/actions/clinic";

interface PreviewLayoutSwitcherProps {
  activeLayout: PrescriptionLayoutId;
  onChangeLayout: (layoutId: PrescriptionLayoutId) => void;
  savedDefaultLayout?: PrescriptionLayoutId | null;
  savedPrescriptionLayout?: PrescriptionLayoutId | null;
  prescriptionId?: string;
  onSavedAsDefault?: (layoutId: PrescriptionLayoutId) => void;
  compact?: boolean;
}

export function PreviewLayoutSwitcher({
  activeLayout,
  onChangeLayout,
  savedDefaultLayout,
  savedPrescriptionLayout,
  prescriptionId,
  onSavedAsDefault,
  compact = false,
}: PreviewLayoutSwitcherProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveDefault = async () => {
    setIsSaving(true);
    setSavedNotice(null);
    try {
      const res = await updateDoctorPrescriptionLayout(activeLayout, prescriptionId);
      onSavedAsDefault?.(res.prescriptionLayout);
      setSavedNotice("Saved permanently");
      router.refresh();
      setTimeout(() => setSavedNotice(null), 3000);
    } catch {
      setSavedNotice("Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const showSaveButton =
    (savedDefaultLayout !== undefined && activeLayout !== savedDefaultLayout) ||
    (savedPrescriptionLayout !== undefined &&
      savedPrescriptionLayout !== null &&
      activeLayout !== savedPrescriptionLayout);

  return (
    <div
      className={`no-print flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      }`}
    >
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 mr-1">
          <LayoutTemplate className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Preview Layout:</span>
        </span>
        {PRESCRIPTION_LAYOUTS.map((layout) => {
          const isActive = activeLayout === layout.id;
          return (
            <button
              key={layout.id}
              type="button"
              onClick={() => {
                onChangeLayout(layout.id);
                setSavedNotice(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                isActive
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
              title={layout.name}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/60 shrink-0"
                style={{ backgroundColor: layout.swatchPrimary }}
              />
              <span>
                {layout.number}. {layout.shortName}
              </span>
              {isActive && <Check className="h-3 w-3 shrink-0" />}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {savedNotice && (
          <span className="text-[11px] font-semibold text-emerald-700">
            {savedNotice}
          </span>
        )}
        {showSaveButton && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isSaving}
            onClick={handleSaveDefault}
            className="h-7 px-2.5 text-[11px] font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-50"
          >
            <Save className="h-3 w-3 mr-1" />
            {isSaving ? "Saving..." : "Set as My Default"}
          </Button>
        )}
      </div>
    </div>
  );
}
