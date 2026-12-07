"use client";

import { useState } from "react";
import { A4PreviewStage } from "./a4-preview-stage";
import { PrescriptionRenderer } from "./prescription-renderer";
import { PreviewLayoutSwitcher } from "./preview-layout-switcher";
import {
  normalizePrescriptionLayout,
  type PrescriptionLayoutId,
  type TemplatePresetId,
} from "./template-presets";

interface PrescriptionDetailViewerProps {
  rx: any;
  preset: TemplatePresetId;
  savedDefaultLayout?: PrescriptionLayoutId | null;
  showVerification: boolean;
}

/**
 * Responsive A4 document viewer for Prescription Detail (/prescriptions/[id]).
 * Defaults to the prescription's historical layout snapshot (or Layout 1 for legacy rows),
 * while allowing the doctor to temporarily preview any of the 5 layouts before printing.
 */
export function PrescriptionDetailViewer({
  rx,
  preset,
  savedDefaultLayout,
  showVerification,
}: PrescriptionDetailViewerProps) {
  const [activeLayout, setActiveLayout] = useState<PrescriptionLayoutId>(() =>
    normalizePrescriptionLayout(preset)
  );
  const [doctorDefault, setDoctorDefault] = useState<PrescriptionLayoutId | null | undefined>(
    savedDefaultLayout
  );
  const [savedRxLayout, setSavedRxLayout] = useState<PrescriptionLayoutId>(() =>
    normalizePrescriptionLayout(preset)
  );

  return (
    <div className="w-full max-w-[796px] mx-auto space-y-3 print:max-w-none print:space-y-0">
      <PreviewLayoutSwitcher
        activeLayout={activeLayout}
        onChangeLayout={setActiveLayout}
        savedDefaultLayout={doctorDefault}
        savedPrescriptionLayout={savedRxLayout}
        prescriptionId={rx.id}
        onSavedAsDefault={(layout) => {
          setDoctorDefault(layout);
          setSavedRxLayout(layout);
        }}
      />

      <div className="shadow-md rounded-xl overflow-hidden bg-white border border-slate-200 print:shadow-none print:rounded-none print:bg-white print:p-0 print:border-0">
        <A4PreviewStage
          edgeToEdge={true}
          fitMobileViewport={true}
          zoomMode="fit-width"
        >
          <PrescriptionRenderer
            rx={rx}
            preset={activeLayout}
            showVerification={showVerification}
            fixedA4={true}
          />
        </A4PreviewStage>
      </div>
    </div>
  );
}
