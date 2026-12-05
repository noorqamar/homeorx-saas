import { notFound } from "next/navigation";
import Link from "next/link";
import { getPrescriptionById } from "@/app/actions/prescriptions";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Copy,
  Edit3,
} from "lucide-react";
import { DeletePrescriptionButton } from "./delete-prescription-button";
import { DirectPrintButton } from "./direct-print-button";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import { A4PreviewStage } from "@/components/prescription-templates/a4-preview-stage";
import { type TemplatePresetId } from "@/components/prescription-templates/template-presets";

export const dynamic = "force-dynamic";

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
          <DirectPrintButton />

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

      {/* Redesigned Prescription Document Renderer (Full-width A4 zoomed edge-to-edge) */}
      <div className="shadow-md rounded-xl overflow-hidden bg-white border border-slate-200 print:shadow-none print:rounded-none print:bg-white print:p-0 print:border-0">
        <A4PreviewStage edgeToEdge={true}>
          <PrescriptionRenderer
            rx={rx}
            preset={preset}
            showVerification={rx.tenant?.showQrCode ?? true}
            fixedA4={true}
          />
        </A4PreviewStage>
      </div>
    </div>
  );
}
