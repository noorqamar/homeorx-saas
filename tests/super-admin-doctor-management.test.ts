import assert from "node:assert/strict";
import { startEphemeralPostgres } from "./helpers/pg-test-server";

(process.env as Record<string, string | undefined>).NODE_ENV = "test";
process.env.HOMEORX_TEST_HARNESS = "1";
process.env.AUTH_SECRET = "test-suite-cryptographic-auth-secret-key-at-least-64-characters-long";
process.env.SESSION_SECRET = process.env.AUTH_SECRET;

let passed = 0;

async function runTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    throw err;
  }
}

async function main() {
  const pgServer = await startEphemeralPostgres();
  process.env.DATABASE_URL = pgServer.databaseUrl;
  process.env.DIRECT_URL = pgServer.databaseUrl;

  const { db } = await import("../src/lib/db");
  const { signSessionToken, __setTestSessionToken, resolveVerifiedDoctorFromToken } = await import("../src/lib/auth");
  const { resolveDoctorSubscriptionState, reconcileExpiredSubscriptions } = await import("../src/lib/subscription");
  const { getFeatureAccess, verifyPrescriptionCreationQuota } = await import("../src/lib/feature-gate");
  const {
    getDoctorManagementDetail,
    getDoctorScopedPatients,
    getDoctorScopedPrescriptions,
    activateDoctorSubscription,
    extendDoctorSubscription,
    changeDoctorPlan,
    setDoctorSubscriptionExpiry,
    revokeDoctorPaidAccess,
    revokeDoctorSessions,
    setDoctorTemporaryLoginLock,
    setDoctorPaidFeatureRestriction,
  } = await import("../src/app/actions/super-admin-doctors");

  const adminTenant = await db.tenant.create({
    data: { id: "tenant-superadmin", name: "Super Admin Clinic", email: "ch.noorulqamar@gmail.com", accountStatus: "active" },
  });
  const superAdmin = await db.doctor.create({
    data: {
      tenantId: adminTenant.id,
      email: "ch.noorulqamar@gmail.com",
      googleEmail: "ch.noorulqamar@gmail.com",
      firebaseUid: "uid-super-admin",
      name: "Dr. Noor Ul Qamar",
      role: "SUPER_ADMIN",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tenantA = await db.tenant.create({
    data: { name: "Clinic A", email: "doca@clinic.test", accountStatus: "active" },
  });
  const docA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doca@clinic.test",
      firebaseUid: "uid-doc-a",
      name: "Dr. Alpha",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const patA = await db.patient.create({
    data: {
      tenantId: tenantA.id,
      ownerDoctorId: docA.id,
      patientNumber: "PAT-2026-0001",
      name: "Alpha Patient",
      gender: "Male",
      age: 34,
    },
  });
  await db.prescription.create({
    data: {
      tenantId: tenantA.id,
      patientId: patA.id,
      doctorId: docA.id,
      prescriptionNumber: "RX-2026-000001",
    },
  });

  const tokenAdmin = signSessionToken({
    doctorId: superAdmin.id,
    tenantId: adminTenant.id,
    email: superAdmin.email,
    name: superAdmin.name,
    role: "SUPER_ADMIN",
    firebaseUid: "uid-super-admin",
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  const tokenA = signSessionToken({
    doctorId: docA.id,
    tenantId: tenantA.id,
    email: docA.email,
    name: docA.name,
    role: "DOCTOR",
    firebaseUid: "uid-doc-a",
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  console.log("\nRunning Super Admin Doctor Management & Subscription Control Tests...\n");

  await runTest("1. Regular doctor is denied access to Super Admin doctor management actions", async () => {
    __setTestSessionToken(tokenA);
    await assert.rejects(() => getDoctorManagementDetail(docA.id), /FORBIDDEN/i);
    await assert.rejects(() => getDoctorScopedPatients(docA.id), /FORBIDDEN/i);
    await assert.rejects(() => getDoctorScopedPrescriptions(docA.id), /FORBIDDEN/i);
    await assert.rejects(
      () => activateDoctorSubscription({ doctorId: docA.id, planCode: "PRO_MONTHLY" }),
      /FORBIDDEN/i
    );
  });

  await runTest("2. Super Admin activates, extends, and changes plan with SubscriptionHistory + AuditLog", async () => {
    __setTestSessionToken(tokenAdmin);
    await activateDoctorSubscription({ doctorId: docA.id, planCode: "PRO_MONTHLY", durationDays: 30 });
    await extendDoctorSubscription({ doctorId: docA.id, additionalDays: 15 });
    await changeDoctorPlan({ doctorId: docA.id, planCode: "PRO_YEARLY" });

    const detail = await getDoctorManagementDetail(docA.id);
    assert.equal(detail.subscription.planCode, "PRO_YEARLY");
    assert.equal(detail.subscription.planType, "PAID");
    assert.equal(detail.subscription.hasPaidEntitlements, true);
    assert.ok(detail.subscriptionHistory.length >= 3);
    assert.equal(detail.statistics.totalPatients, 1);
    assert.equal(detail.statistics.totalPrescriptions, 1);
  });

  await runTest("3. Expired subscription loses paid entitlements immediately on server even before cron runs", async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    await db.doctor.update({
      where: { id: docA.id },
      data: {
        planCode: "PRO_MONTHLY",
        planType: "PAID",
        subscriptionStatus: "ACTIVE",
        subscriptionExpiryAt: yesterday,
      },
    });

    const freshDoc = await db.doctor.findUnique({ where: { id: docA.id } });
    const resolved = resolveDoctorSubscriptionState(freshDoc!);
    assert.equal(resolved.isExpired, true);
    assert.equal(resolved.effectiveStatus, "EXPIRED");
    assert.equal(resolved.hasPaidEntitlements, false);

    const access = getFeatureAccess("active", freshDoc!);
    assert.equal(access.canPrintCleanLetterhead, false);
    assert.equal(access.dailyPrescriptionLimit, 5);

    const quota = await verifyPrescriptionCreationQuota(tenantA.id, docA.id);
    assert.equal(quota.isDemo, true);
    assert.equal(quota.limit, 5);
  });

  await runTest("4. Idempotent reconciliation reverts expired PAID doctors to FREE and preserves all clinical data", async () => {
    const firstRun = await reconcileExpiredSubscriptions();
    assert.equal(firstRun.reconciledCount, 1);
    assert.ok(firstRun.doctorIds.includes(docA.id));

    const secondRun = await reconcileExpiredSubscriptions();
    assert.equal(secondRun.reconciledCount, 0);

    const afterDoc = await db.doctor.findUnique({ where: { id: docA.id } });
    assert.equal(afterDoc?.planCode, "FREE");
    assert.equal(afterDoc?.planType, "FREE");
    assert.equal(afterDoc?.subscriptionStatus, "EXPIRED");

    // Clinical records must be untouched
    assert.equal(await db.patient.count({ where: { ownerDoctorId: docA.id } }), 1);
    assert.equal(await db.prescription.count({ where: { doctorId: docA.id } }), 1);
  });

  await runTest("5. Paid feature restriction & revoke paid access enforce server-side gating", async () => {
    __setTestSessionToken(tokenAdmin);
    await activateDoctorSubscription({ doctorId: docA.id, planCode: "PRO_MONTHLY", durationDays: 30 });
    await setDoctorPaidFeatureRestriction({ doctorId: docA.id, restricted: true, reason: "Policy check" });

    const restrictedQuota = await verifyPrescriptionCreationQuota(tenantA.id, docA.id);
    assert.equal(restrictedQuota.isDemo, true);
    assert.equal(restrictedQuota.limit, 5);

    await revokeDoctorPaidAccess({ doctorId: docA.id, reason: "Chargeback" });
    const detail = await getDoctorManagementDetail(docA.id);
    assert.equal(detail.subscription.planCode, "FREE");
    assert.equal(detail.subscription.paidFeaturesRestricted, true);
  });

  await runTest("6. Temporary login lock & session revocation invalidate sessions while preserving clinical records", async () => {
    __setTestSessionToken(tokenAdmin);
    await revokeDoctorSessions(docA.id, "Security review");
    assert.equal(await resolveVerifiedDoctorFromToken(tokenA), null);

    await setDoctorTemporaryLoginLock({ doctorId: docA.id, lockHours: 24, reason: "Temp lock" });
    const lockedDoc = await db.doctor.findUnique({ where: { id: docA.id } });
    assert.ok(lockedDoc?.loginDisabledUntil && lockedDoc.loginDisabledUntil > new Date());

    // Clinical records remain 100% intact
    const scopedPatients = await getDoctorScopedPatients(docA.id);
    const scopedRx = await getDoctorScopedPrescriptions(docA.id);
    assert.equal(scopedPatients.total, 1);
    assert.equal(scopedRx.total, 1);
  });

  console.log(`\n==================================================`);
  console.log(`🛡️  SUPER ADMIN MANAGEMENT TESTS: ${passed} / 6 PASSED`);
  console.log(`==================================================\n`);

  await db.$disconnect();
  await pgServer.stop();
}

main().catch((err) => {
  console.error("Super Admin doctor management tests failed:", err);
  process.exit(1);
});
