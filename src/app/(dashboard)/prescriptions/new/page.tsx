import { getPrescriptionOptions } from "@/app/actions/medicines";
import { getNextPrescriptionNumber } from "@/app/actions/prescriptions";
import { getClinicProfile } from "@/app/actions/clinic";
import { getTenantContext } from "@/lib/tenant";
import { PrescriptionFormClient } from "./prescription-form-client";

export const dynamic = "force-dynamic";

export default async function NewPrescriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ draftId?: string }>;
}) {
  const [{ draftId }, options, nextRxNumber, clinicBranding, ctx] = await Promise.all([
    searchParams,
    getPrescriptionOptions(),
    getNextPrescriptionNumber(),
    getClinicProfile().catch(() => null),
    getTenantContext(),
  ]);

  return (
    <PrescriptionFormClient
      preloadedOptions={options}
      initialRxNumber={nextRxNumber}
      clinicBranding={clinicBranding}
      initialDraftId={draftId || null}
      doctorScope={{
        tenantId: ctx.tenantId,
        doctorId: ctx.doctorId || ctx.actorUid,
      }}
    />
  );
}
