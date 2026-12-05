import { redirect } from "next/navigation";
import { getCurrentDoctor } from "@/app/actions/auth";
import { getClinicalLibraryItems } from "@/app/actions/clinical-libraries";
import { getChiefComplaintManagementItems } from "@/app/actions/chief-complaints";
import { ClinicalLibraryClient } from "./clinical-library-client";

export const dynamic = "force-dynamic";

export default async function ClinicalLibraryPage() {
  const doctor = await getCurrentDoctor();
  if (!doctor) {
    redirect("/login?reauth=1");
  }

  const [aggravating, relieving, investigations, chiefComplaints] = await Promise.all([
    getClinicalLibraryItems("aggravating", { includeInactive: true }),
    getClinicalLibraryItems("relieving", { includeInactive: true }),
    getClinicalLibraryItems("investigation", { includeInactive: true }),
    getChiefComplaintManagementItems({ includeInactive: true }),
  ]);

  return (
    <ClinicalLibraryClient
      initialData={{
        aggravating,
        relieving,
        investigation: investigations,
      }}
      initialChiefComplaints={chiefComplaints}
      isSuperAdmin={doctor.role === "SUPER_ADMIN"}
    />
  );
}
