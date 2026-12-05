import { redirect, notFound } from "next/navigation";
import { getCurrentDoctor } from "@/app/actions/auth";
import {
  getDoctorManagementDetail,
  getDoctorScopedPatients,
  getDoctorScopedPrescriptions,
} from "@/app/actions/super-admin-doctors";
import { DoctorManagementClient } from "./doctor-management-client";

export const dynamic = "force-dynamic";

export default async function SuperAdminDoctorDetailPage({
  params,
}: {
  params: Promise<{ doctorId: string }>;
}) {
  const current = await getCurrentDoctor();
  if (!current || current.role !== "SUPER_ADMIN" || current.accountStatus !== "active") {
    redirect("/login?reauth=1");
  }

  const { doctorId } = await params;

  let detail;
  let initialPatients;
  let initialPrescriptions;
  try {
    [detail, initialPatients, initialPrescriptions] = await Promise.all([
      getDoctorManagementDetail(doctorId),
      getDoctorScopedPatients(doctorId, "", 1, 15),
      getDoctorScopedPrescriptions(doctorId, "", 1, 15),
    ]);
  } catch {
    notFound();
  }

  return (
    <DoctorManagementClient
      initialDetail={detail}
      initialPatients={initialPatients}
      initialPrescriptions={initialPrescriptions}
    />
  );
}
