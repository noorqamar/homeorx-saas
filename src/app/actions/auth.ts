"use server";

import { ensureDbSchema } from "@/lib/db";
import { destroySession, getVerifiedSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { revalidatePath } from "next/cache";

/**
 * Returns the current verified practitioner strictly from server-side session verification.
 * Never returns demo or unauthenticated placeholder users.
 */
export async function getCurrentDoctor() {
  await ensureDbSchema();
  const session = await getVerifiedSession();
  if (!session || !session.doctor) return null;

  return {
    id: session.doctor.id,
    firebaseUid: session.doctor.firebaseUid,
    name: session.doctor.name,
    doctorName: session.doctor.name,
    email: session.doctor.email,
    googleEmail: session.doctor.googleEmail,
    role: session.doctor.role,
    qualification: session.doctor.qualification,
    avatar: session.doctor.avatar || null,
    clinicLogo: session.doctor.tenant?.logo || null,
    clinicName: session.doctor.tenant?.name || session.doctor.tenant?.clinicName,
    tenantId: session.doctor.tenantId,
    status: session.doctor.status,
    accountStatus: session.doctor.accountStatus,
  };
}

/**
 * Secure Logout: clears HttpOnly session cookie and records audit event.
 */
export async function logoutDoctor() {
  const session = await getVerifiedSession().catch(() => null);
  await destroySession();
  if (session?.doctor) {
    await recordAuditLog({
      actorUid: session.doctor.firebaseUid || session.doctor.id,
      targetUid: session.doctor.firebaseUid || session.doctor.id,
      eventType: "LOGOUT",
      outcome: "SUCCESS",
    });
  }
  revalidatePath("/");
  return { success: true };
}
