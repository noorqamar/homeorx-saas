import { requireApprovedDoctor } from "./rbac";

export interface TenantContext {
  tenantId: string;
  tenantName: string;
  clinicName: string | null;
  doctorId: string;
  doctorName: string;
  doctorEmail: string;
  doctorRole: string;
  actorUid: string;
}

/**
 * Resolves the active Tenant and Doctor context strictly from an authenticated,
 * approved, and active server session. Never falls back to demo workspaces.
 */
export async function getTenantContext(): Promise<TenantContext> {
  const session = await requireApprovedDoctor();
  const doctor = session.doctor;

  return {
    tenantId: doctor.tenantId,
    tenantName: doctor.tenant?.name || doctor.tenant?.clinicName || "HomeoRx Clinic",
    clinicName: doctor.tenant?.clinicName || doctor.tenant?.name || "HomeoRx Clinic",
    doctorId: doctor.id,
    doctorName: doctor.name,
    doctorEmail: doctor.email,
    doctorRole: doctor.role,
    actorUid: session.actorUid,
  };
}
