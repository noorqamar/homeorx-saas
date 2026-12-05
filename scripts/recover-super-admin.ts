/**
 * Controlled Server-Side Super Admin Recovery Procedure
 * Requires direct server shell access + Firebase Admin Service Account credentials
 * + SUPER_ADMIN_RECOVERY_SECRET environment variable.
 *
 * Usage:
 *   npx tsx scripts/recover-super-admin.ts <target-firebase-uid> <target-email>
 */
import { PrismaClient } from "@prisma/client";
import { setDoctorCustomClaims, revokeDoctorFirebaseAccess, syncDoctorLifecycleToFirestore } from "../src/lib/firebase-admin";
import { recordAuditLog } from "../src/lib/audit";

const prisma = new PrismaClient();

async function runRecovery() {
  const [, , targetUid, targetEmail] = process.argv;
  const recoverySecret = (process.env.SUPER_ADMIN_RECOVERY_SECRET || "").trim();

  if (!recoverySecret || recoverySecret.length < 24) {
    console.error("DENIED: SUPER_ADMIN_RECOVERY_SECRET (24+ chars) must be set in server environment.");
    process.exit(1);
  }

  if (!targetUid || !targetEmail) {
    console.error("Usage: npx tsx scripts/recover-super-admin.ts <firebaseUid> <email>");
    process.exit(1);
  }

  const email = targetEmail.trim().toLowerCase();
  const tenantId = "tenant-superadmin";

  await prisma.tenant.upsert({
    where: { id: tenantId },
    update: { ownerUid: targetUid, accountStatus: "active" },
    create: {
      id: tenantId,
      name: "HomeoRx Central Administration",
      clinicName: "HomeoRx Central Administration",
      ownerUid: targetUid,
      email,
      accountStatus: "active",
    },
  });

  const doctor = await prisma.doctor.upsert({
    where: { email },
    update: {
      firebaseUid: targetUid,
      role: "SUPER_ADMIN",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: { increment: 1 },
    },
    create: {
      firebaseUid: targetUid,
      tenantId,
      name: "Recovered Super Administrator",
      email,
      role: "SUPER_ADMIN",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
    },
  });

  await prisma.systemBootstrap.upsert({
    where: { id: "bootstrap_singleton" },
    update: {
      initialized: true,
      superAdminUid: targetUid,
      superAdminDoctorId: doctor.id,
      initializedAt: new Date(),
    },
    create: {
      id: "bootstrap_singleton",
      initialized: true,
      superAdminUid: targetUid,
      superAdminDoctorId: doctor.id,
      initializedAt: new Date(),
    },
  });

  await setDoctorCustomClaims(targetUid, {
    role: "SUPER_ADMIN",
    accountStatus: "active",
    tenantId,
  });

  await revokeDoctorFirebaseAccess(targetUid, false);

  await syncDoctorLifecycleToFirestore({
    uid: targetUid,
    email,
    displayName: doctor.name,
    role: "SUPER_ADMIN",
    accountStatus: "active",
    status: "APPROVED",
    emailVerified: true,
    tenantId,
    clinicName: "HomeoRx Central Administration",
  });

  await recordAuditLog({
    actorUid: "SERVER_CLI_RECOVERY",
    targetUid,
    eventType: "ROLE_CHANGED",
    outcome: "SUCCESS",
    metadata: { action: "super_admin_recovery", email },
  });

  console.log(`✅ Recovered Super Admin authority for ${email} (${targetUid}).`);
}

runRecovery()
  .catch((err) => {
    console.error("Recovery failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
