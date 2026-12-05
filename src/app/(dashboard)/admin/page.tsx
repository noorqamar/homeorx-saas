import {
  getAllDoctorsAndClinics,
  getDoctorRegistrationRequests,
  getAdminMetrics,
  getAuditLogs,
} from "@/app/actions/admin";
import { AdminPortalClient } from "./admin-portal-client";
import { redirect } from "next/navigation";
import { getCurrentDoctor } from "@/app/actions/auth";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const current = await getCurrentDoctor();

  if (!current || current.role !== "SUPER_ADMIN" || current.accountStatus !== "active") {
    redirect("/login?reauth=1");
  }

  let doctors: any[] = [];
  let registrationRequests: any[] = [];
  let auditLogs: any[] = [];
  let metrics: any = {
    totalDoctors: 0,
    pendingUpgrades: 0,
    rejectedDoctors: 0,
    suspendedDoctors: 0,
    activeDoctors: 0,
    totalClinics: 0,
    totalPrescriptions: 0,
    totalPatients: 0,
  };

  try {
    const [d, r, m, a] = await Promise.all([
      getAllDoctorsAndClinics(),
      getDoctorRegistrationRequests(),
      getAdminMetrics(),
      getAuditLogs(60),
    ]);
    doctors = d;
    registrationRequests = r;
    metrics = m;
    auditLogs = a;
  } catch (err: any) {
    console.warn("SuperAdminPage data fetch note:", err?.message || err);
    redirect("/login?reauth=1");
  }

  return (
    <AdminPortalClient
      initialDoctors={doctors}
      initialRequests={registrationRequests}
      initialAuditLogs={auditLogs}
      metrics={metrics}
    />
  );
}
