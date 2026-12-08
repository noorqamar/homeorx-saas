import { notFound } from "next/navigation";
import { getPrescriptionById } from "@/app/actions/prescriptions";
import { getPrescriptionOptions } from "@/app/actions/medicines";
import { getClinicProfile } from "@/app/actions/clinic";
import { getTenantContext } from "@/lib/tenant";
import { PrescriptionFormClient } from "@/app/(dashboard)/prescriptions/new/prescription-form-client";

export const dynamic = "force-dynamic";

export default async function EditPrescriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [rx, options, clinicBranding, ctx] = await Promise.all([
    getPrescriptionById(id),
    getPrescriptionOptions(),
    getClinicProfile().catch(() => null),
    getTenantContext(),
  ]);

  if (!rx) {
    notFound();
  }

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="no-print">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Edit Prescription
        </h1>
        <p className="text-xs text-slate-500">
          Update prescribed remedies, potencies, dosages, frequencies, or dietary advice for #{rx.prescriptionNumber}.
        </p>
      </div>

      <PrescriptionFormClient
        preloadedOptions={options}
        initialData={rx}
        isEditMode={true}
        clinicBranding={clinicBranding}
        doctorScope={{
          tenantId: ctx.tenantId,
          doctorId: ctx.doctorId || ctx.actorUid,
        }}
      />
    </div>
  );
}
