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

/**
 * Authoritative clinical ownership filter for Patient records.
 * Both regular doctors and Super Admin's personal clinical workspace
 * are strictly scoped to their own tenantId and ownerDoctorId.
 */
export function getClinicalPatientScope(ctx: Pick<TenantContext, "tenantId" | "doctorId">) {
  return {
    tenantId: ctx.tenantId,
    ownerDoctorId: ctx.doctorId,
  } as const;
}

/**
 * Authoritative clinical ownership filter for Prescription and Visit records.
 * Strictly scopes queries to the authenticated doctor's own tenantId and doctorId.
 */
export function getClinicalDoctorScope(ctx: Pick<TenantContext, "tenantId" | "doctorId">) {
  return {
    tenantId: ctx.tenantId,
    doctorId: ctx.doctorId,
  } as const;
}

/**
 * Temporary maintenance / read-only guard.
 * When HOMEORX_READ_ONLY_MODE=1 is set in the runtime environment, clinical
 * mutations are paused safely while read-only viewing remains available.
 */
export function assertClinicalWritesEnabled() {
  if (process.env.HOMEORX_READ_ONLY_MODE === "1") {
    throw new Error(
      "MAINTENANCE: Clinical writes are temporarily paused during database maintenance. Please retry in a few minutes."
    );
  }
}
