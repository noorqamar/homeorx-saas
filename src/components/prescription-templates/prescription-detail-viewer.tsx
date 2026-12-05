"use client";

import { A4PreviewStage } from "./a4-preview-stage";
import { PrescriptionRenderer } from "./prescription-renderer";
import { type TemplatePresetId } from "./template-presets";

interface PrescriptionDetailViewerProps {
  rx: any;
  preset: TemplatePresetId;
  showVerification: boolean;
}

/**
 * Responsive A4 document viewer for Prescription Detail (/prescriptions/[id]).
 * Defaults to Fit Width on mobile/tablet/desktop (zero horizontal clipping)
 * and preserves exact 210mm x 297mm A4 print output.
 */
export function PrescriptionDetailViewer({
  rx,
  preset,
  showVerification,
}: PrescriptionDetailViewerProps) {
  return (
    <div className="w-full max-w-[796px] mx-auto shadow-md rounded-xl overflow-hidden bg-white border border-slate-200 print:max-w-none print:shadow-none print:rounded-none print:bg-white print:p-0 print:border-0">
      <A4PreviewStage
        edgeToEdge={true}
        fitMobileViewport={true}
        zoomMode="fit-width"
      >
        <PrescriptionRenderer
          rx={rx}
          preset={preset}
          showVerification={showVerification}
          fixedA4={true}
        />
      </A4PreviewStage>
    </div>
  );
}
