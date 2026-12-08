import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getPrescriptionById } from "@/app/actions/prescriptions";
import { buildPrescriptionPdfBaseName } from "@/lib/prescription-filename";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Copy,
  Edit3,
} from "lucide-react";
import { DeletePrescriptionButton } from "./delete-prescription-button";
import { DirectPrintButton } from "./direct-print-button";
import { PrescriptionDetailViewer } from "@/components/prescription-templates/prescription-detail-viewer";
import {
  resolveDoctorDefaultLayout,
  resolveHistoricalPrescriptionLayout,
} from "@/components/prescription-templates/template-presets";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const rx = await getPrescriptionById(id).catch(() => null);
  if (!rx) return {};
  return {
    title: {
      absolute: buildPrescriptionPdfBaseName(rx),
    },
  };
}

export default async function PrescriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const rx = await getPrescriptionById(id);

  if (!rx) {
    notFound();
  }

  const preset = resolveHistoricalPrescriptionLayout({
    prescriptionLayoutId: rx.layoutId,
    doctorLayout: rx.doctor?.prescriptionLayout,
    clinicLayout: rx.tenant?.templatePreset,
  });
  const savedDefaultLayout = resolveDoctorDefaultLayout({
    doctorLayout: rx.doctor?.prescriptionLayout,
    clinicLayout: rx.tenant?.templatePreset,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:max-w-none print:m-0 print:p-0 print:space-y-0">
      {/* Top Breadcrumb & Action Bar */}
      <div className="no-print flex flex-row items-center justify-between gap-1.5 sm:gap-4 flex-nowrap overflow-x-auto">
        <Link
          href="/prescriptions"
          aria-label="Back to Prescriptions"
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors shrink-0 h-8 px-1.5 sm:px-0"
        >
          <ArrowLeft className="h-4 w-4 sm:mr-1" />
          <span className="hidden sm:inline">Back to Prescriptions</span>
        </Link>

        {/* Action Buttons: Edit, Print, Duplicate, Delete */}
        <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Edit Prescription Button */}
          <Link href={`/prescriptions/${rx.id}/edit`}>
            <Button
              variant="primary"
              size="sm"
              className="font-bold shadow-xs bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8 px-2.5 sm:px-3"
            >
              <Edit3 className="h-3.5 w-3.5 mr-1 sm:mr-1.5" />
              <span className="sm:hidden">Edit</span>
              <span className="hidden sm:inline">Edit Prescription</span>
            </Button>
          </Link>

          {/* Direct Print / Save as PDF Button */}
          <DirectPrintButton pdfBaseName={buildPrescriptionPdfBaseName(rx)} />

          {/* Copy / Duplicate Button */}
          <Link href={`/prescriptions/new?duplicateFrom=${rx.id}`}>
            <Button variant="secondary" size="sm" className="text-xs h-8 px-2.5 sm:px-3">
              <Copy className="h-3.5 w-3.5 mr-1 sm:mr-1.5" />
              <span className="sm:hidden">Repeat</span>
              <span className="hidden sm:inline">Repeat / Duplicate</span>
            </Button>
          </Link>

          {/* Delete Button */}
          <DeletePrescriptionButton prescriptionId={rx.id} />
        </div>
      </div>

      {/* Redesigned Prescription Document Renderer (Responsive A4 Viewer with Zoom & Print Parity) */}
      <PrescriptionDetailViewer
        rx={rx}
        preset={preset}
        savedDefaultLayout={savedDefaultLayout}
        showVerification={rx.tenant?.showQrCode ?? true}
      />
    </div>
  );
}
