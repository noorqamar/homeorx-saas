"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import { type TemplatePresetId } from "@/components/prescription-templates/template-presets";
import { buildPrescriptionPdfBaseName } from "@/lib/prescription-filename";

export function PrintPrescriptionClient({ rx }: { rx: any }) {
  const activePreset = (rx.tenant?.templatePreset as TemplatePresetId) || "sage";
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
      {/* Top Action Bar (Hidden on Print) */}
      <div className="max-w-[1000px] mx-auto mb-3 sm:mb-5 no-print space-y-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
          <Link
            href={`/prescriptions/${rx.id}`}
            className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors min-h-[44px] sm:min-h-0"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Prescription Viewer
          </Link>

          <Button
            variant="primary"
            size="md"
            onClick={handlePrint}
            className="font-bold shadow-md bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 text-xs min-h-[44px] sm:min-h-0"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            Print / Save as PDF (A4)
          </Button>
        </div>
      </div>

      {/* A4 Single-Page Clinical Prescription */}
      <PrescriptionRenderer
        rx={rx}
        preset={activePreset}
        showVerification={rx.tenant?.showQrCode ?? true}
        fixedA4={true}
      />
    </div>
  );
}
