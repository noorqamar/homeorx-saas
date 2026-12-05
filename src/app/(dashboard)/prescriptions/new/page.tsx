import { getPrescriptionOptions } from "@/app/actions/medicines";
import { getNextPrescriptionNumber } from "@/app/actions/prescriptions";
import { getClinicProfile } from "@/app/actions/clinic";
import { PrescriptionFormClient } from "./prescription-form-client";

export const dynamic = "force-dynamic";

export default async function NewPrescriptionPage() {
  const [options, nextRxNumber, clinicBranding] = await Promise.all([
    getPrescriptionOptions(),
    getNextPrescriptionNumber(),
    getClinicProfile().catch(() => null),
  ]);

  return (
    <PrescriptionFormClient
      preloadedOptions={options}
      initialRxNumber={nextRxNumber}
      clinicBranding={clinicBranding}
    />
  );
}
