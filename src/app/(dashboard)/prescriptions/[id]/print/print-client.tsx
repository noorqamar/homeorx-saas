"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import { A4PreviewStage } from "@/components/prescription-templates/a4-preview-stage";
import { PreviewLayoutSwitcher } from "@/components/prescription-templates/preview-layout-switcher";
import {
  resolveDoctorDefaultLayout,
  resolveHistoricalPrescriptionLayout,
  type PrescriptionLayoutId,
} from "@/components/prescription-templates/template-presets";
import { buildPrescriptionPdfBaseName } from "@/lib/prescription-filename";

export function PrintPrescriptionClient({ rx }: { rx: any }) {
  const [activePreset, setActivePreset] = useState<PrescriptionLayoutId>(() =>
    resolveHistoricalPrescriptionLayout({
      prescriptionLayoutId: rx.layoutId,
    })
  );
  const [savedDefaultLayout, setSavedDefaultLayout] = useState<PrescriptionLayoutId>(() =>
    resolveDoctorDefaultLayout({
      doctorLayout: rx.doctor?.prescriptionLayout,
      clinicLayout: rx.tenant?.templatePreset,
    })
  );
  const pdfBaseName = buildPrescriptionPdfBaseName(rx);

  useEffect(() => {
    document.title = pdfBaseName;
  }, [pdfBaseName]);

  const handlePrint = () => {
    document.title = pdfBaseName;
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 py-3 sm:py-6 px-2 sm:px-4 print:bg-white print:p-0 print:m-0 print:min-h-0 print:w-[210mm]">
      {/* Top Action Bar & Layout Switcher (Hidden on Print) */}
      <div className="max-w-[1000px] mx-auto mb-3 sm:mb-5 no-print space-y-2.5">
        <div className="flex flex-row items-center justify-between gap-2 bg-white px-3 py-2 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
          <Link
            href={`/prescriptions/${rx.id}`}
            className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors h-9 sm:h-auto shrink-0"
          >
            <ArrowLeft className="h-4 w-4 mr-1 sm:mr-1.5" />
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">Back to Prescription Viewer</span>
          </Link>

          <Button
            variant="primary"
            size="sm"
            onClick={handlePrint}
            className="font-bold shadow-md bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 text-xs h-9 px-3 sm:px-4"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            <span className="sm:hidden">Print / Save PDF</span>
            <span className="hidden sm:inline">Print / Save as PDF (A4)</span>
          </Button>
        </div>

        <PreviewLayoutSwitcher
          activeLayout={activePreset}
          onChangeLayout={setActivePreset}
          savedDefaultLayout={savedDefaultLayout}
          onSavedAsDefault={setSavedDefaultLayout}
        />
      </div>

      {/* A4 Single-Page Clinical Prescription (Fit-Width on Mobile, Exact A4 on Print) */}
      <div className="max-w-[1000px] mx-auto shadow-md rounded-xl overflow-hidden bg-white border border-slate-200 print:max-w-none print:shadow-none print:rounded-none print:bg-white print:p-0 print:border-0">
        <A4PreviewStage
          edgeToEdge={true}
          fitMobileViewport={true}
          zoomMode="fit-width"
        >
          <PrescriptionRenderer
            rx={rx}
            preset={activePreset}
            showVerification={rx.tenant?.showQrCode ?? true}
            fixedA4={true}
          />
        </A4PreviewStage>
      </div>
    </div>
  );
}
