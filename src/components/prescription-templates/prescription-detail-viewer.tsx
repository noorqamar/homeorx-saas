"use client";

import { useState } from "react";
import { ZoomIn, ZoomOut, Maximize2, RotateCcw, Minimize2 } from "lucide-react";
import { A4PreviewStage } from "./a4-preview-stage";
import { PrescriptionRenderer } from "./prescription-renderer";
import { type TemplatePresetId } from "./template-presets";
import { MAX_PREVIEW_ZOOM, stepZoomScale } from "@/lib/a4-preview";

interface PrescriptionDetailViewerProps {
  rx: any;
  preset: TemplatePresetId;
  showVerification: boolean;
}

/**
 * Responsive A4 document viewer for Prescription Detail (/prescriptions/[id]).
 * Defaults to Fit Width on mobile/tablet/desktop (zero horizontal clipping),
 * provides Fit Page, Zoom In/Out, and Reset controls (hidden in @media print),
 * and preserves exact 210mm x 297mm A4 print output.
 */
export function PrescriptionDetailViewer({
  rx,
  preset,
  showVerification,
}: PrescriptionDetailViewerProps) {
  const [zoomMode, setZoomMode] = useState<"fit-width" | "fit-page" | "manual">("fit-width");
  const [manualScale, setManualScale] = useState(1);
  const [resolvedScale, setResolvedScale] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(100);

  return (
    <div className="shadow-md rounded-xl overflow-hidden bg-white border border-slate-200 print:shadow-none print:rounded-none print:bg-white print:p-0 print:border-0">
      {/* Responsive Document Viewer Toolbar (Hidden in @media print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900 text-white border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom Out"
            disabled={resolvedScale <= 0.36}
            onClick={() => {
              const next = stepZoomScale(resolvedScale, "out", 0.35);
              setZoomMode("manual");
              setManualScale(next);
            }}
            className="min-h-[38px] min-w-[38px] sm:min-h-[32px] sm:min-w-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <span
            data-testid="detail-zoom-percent"
            className="text-xs font-mono font-bold text-emerald-300 min-w-[44px] text-center"
          >
            {zoomPercent}%
          </span>

          <button
            type="button"
            aria-label="Zoom In"
            disabled={resolvedScale >= MAX_PREVIEW_ZOOM - 0.01}
            onClick={() => {
              const next = stepZoomScale(resolvedScale, "in", 0.35);
              setZoomMode("manual");
              setManualScale(next);
            }}
            className="min-h-[38px] min-w-[38px] sm:min-h-[32px] sm:min-w-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomMode("fit-width")}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              zoomMode === "fit-width"
                ? "bg-emerald-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            <span>Fit Width</span>
          </button>

          <button
            type="button"
            onClick={() => setZoomMode("fit-page")}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              zoomMode === "fit-page"
                ? "bg-emerald-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            <Minimize2 className="h-3 w-3" />
            <span>Fit Page</span>
          </button>

          <button
            type="button"
            aria-label="Reset Zoom"
            onClick={() => setZoomMode("fit-width")}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <A4PreviewStage
        edgeToEdge={true}
        fitMobileViewport={true}
        zoomMode={zoomMode}
        manualScale={manualScale}
        onScaleChange={(scale, pct) => {
          setResolvedScale(scale);
          setZoomPercent(pct);
        }}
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
