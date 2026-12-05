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
import { type TemplatePresetId } from "@/components/prescription-templates/template-presets";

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

  const preset = (rx.tenant?.templatePreset as TemplatePresetId) || "sage";

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:max-w-none print:m-0 print:p-0 print:space-y-0">
      {/* Top Breadcrumb & Action Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/prescriptions"
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Prescriptions
        </Link>

        {/* Action Buttons: Edit, Print, Duplicate, Delete */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Edit Prescription Button */}
          <Link href={`/prescriptions/${rx.id}/edit`}>
            <Button
              variant="primary"
              size="sm"
              className="font-bold shadow-xs bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
            >
              <Edit3 className="h-3.5 w-3.5 mr-1.5" />
              Edit Prescription
            </Button>
          </Link>

          {/* Direct Print / Save as PDF Button */}
          <DirectPrintButton pdfBaseName={buildPrescriptionPdfBaseName(rx)} />

          {/* Copy / Duplicate Button */}
          <Link href={`/prescriptions/new?duplicateFrom=${rx.id}`}>
            <Button variant="secondary" size="sm" className="text-xs">
              <Copy className="h-3.5 w-3.5 mr-1.5" />
              Repeat / Duplicate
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
        showVerification={rx.tenant?.showQrCode ?? true}
      />
    </div>
  );
}
