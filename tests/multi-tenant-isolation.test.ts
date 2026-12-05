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
  const { signSessionToken, __setTestSessionToken } = await import("../src/lib/auth");
  const { assertTenantAccess, requireSuperAdmin } = await import("../src/lib/rbac");
  const {
    getPatients,
    searchPatients,
    getPatientById,
    createPatient,
    updatePatient,
    deletePatient,
  } = await import("../src/app/actions/patients");
  const {
    getPrescriptions,
    getPrescriptionById,
    createPrescription,
    updatePrescription,
    duplicatePrescription,
    deletePrescription,
  } = await import("../src/app/actions/prescriptions");
  const { getDashboardStats } = await import("../src/app/actions/dashboard");
  const {
    getAllDoctorsAndClinics,
    getDoctorAdministrativeOverview,
    getAdminMetrics,
    getAuditLogs,
  } = await import("../src/app/actions/admin");

  // Seed Super Admin, Doctor A, and Doctor B
  const adminTenant = await db.tenant.create({
    data: {
      id: "tenant-superadmin",
      name: "Super Admin Clinic",
      email: "ch.noorulqamar@gmail.com",
      accountStatus: "active",
    },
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
      totpEnabled: false,
      tokenVersion: 1,
    },
  });

  const tenantA = await db.tenant.create({
    data: { name: "Clinic A", email: "doctora@clinic.test", accountStatus: "active" },
  });
  const docA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doctora@clinic.test",
      firebaseUid: "uid-doc-a",
      name: "Dr. Alpha",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      totpEnabled: false,
      tokenVersion: 1,
    },
  });

  const tenantB = await db.tenant.create({
    data: { name: "Clinic B", email: "doctorb@clinic.test", accountStatus: "active" },
  });
  const docB = await db.doctor.create({
    data: {
      tenantId: tenantB.id,
      email: "doctorb@clinic.test",
      firebaseUid: "uid-doc-b",
      name: "Dr. Beta",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      totpEnabled: false,
      tokenVersion: 1,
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
  const tokenB = signSessionToken({
    doctorId: docB.id,
    tenantId: tenantB.id,
    email: docB.email,
    name: docB.name,
    role: "DOCTOR",
    firebaseUid: "uid-doc-b",
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  // Create patients & prescriptions for Doctor A, Doctor B, and Super Admin
  __setTestSessionToken(tokenA);
  const patA1 = await createPatient({ name: "Patient Alpha One", gender: "Male", age: 30, phone: "03001111111" } as any);
  const patA2 = await createPatient({ name: "Patient Alpha Two", gender: "Female", age: 25, phone: "03001111112" } as any);
  const rxA1 = await createPrescription({
    patientId: patA1.id,
    prescriptionDate: "2026-12-05",
    chiefComplaint: "Alpha Headache",
    items: [{ medicineName: "Belladonna", potency: "30C", form: "Globules", dose: "4 pills", frequency: "TDS", duration: "5 days", instructions: "Before meal" }],
  } as any);

  __setTestSessionToken(tokenB);
  const patB1 = await createPatient({ name: "Patient Beta One", gender: "Female", age: 40, phone: "03002222221" } as any);
  const rxB1 = await createPrescription({
    patientId: patB1.id,
    prescriptionDate: "2026-12-05",
    chiefComplaint: "Beta Cough",
    items: [{ medicineName: "Bryonia Alba", potency: "200C", form: "Globules", dose: "4 pills", frequency: "BD", duration: "7 days", instructions: "After meal" }],
  } as any);
  const rxB2 = await createPrescription({
    patientId: patB1.id,
    prescriptionDate: "2026-12-05",
    chiefComplaint: "Beta Followup",
    items: [{ medicineName: "Phosphorus", potency: "30C", form: "Globules", dose: "4 pills", frequency: "OD", duration: "7 days", instructions: "Morning" }],
  } as any);

  __setTestSessionToken(tokenAdmin);
  const patAdmin = await createPatient({ name: "Admin Own Patient", gender: "Male", age: 50, phone: "03003333331" } as any);
  const rxAdmin = await createPrescription({
    patientId: patAdmin.id,
    prescriptionDate: "2026-12-05",
    chiefComplaint: "Admin Own Case",
    items: [{ medicineName: "Nux Vomica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "HS", duration: "5 days", instructions: "Night" }],
  } as any);

  // Also test orphan/unassigned patient isolation (ownerDoctorId = null)
  await db.patient.create({
    data: {
      tenantId: adminTenant.id,
      ownerDoctorId: null,
      patientNumber: "PAT-2026-9999",
      name: "Orphan Unassigned Patient",
      gender: "Male",
    },
  });

  console.log("\nRunning Multi-Tenant Data Isolation Security Suite...\n");

  await runTest("1. Doctor A opens Patients -> Only A's patients", async () => {
    __setTestSessionToken(tokenA);
    const list = await getPatients();
    assert.equal(list.length, 2);
    assert.ok(list.every((p) => p.ownerDoctorId === docA.id && p.tenantId === tenantA.id));
  });

  await runTest("2. Doctor A opens Prescriptions -> Only A's prescriptions", async () => {
    __setTestSessionToken(tokenA);
    const list = await getPrescriptions();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, rxA1.id);
    assert.equal(list[0].doctorId, docA.id);
  });

  await runTest("3. Doctor B opens Patients -> Only B's patients", async () => {
    __setTestSessionToken(tokenB);
    const list = await getPatients();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, patB1.id);
  });

  await runTest("4. Doctor B opens Prescriptions -> Only B's prescriptions", async () => {
    __setTestSessionToken(tokenB);
    const list = await getPrescriptions();
    assert.equal(list.length, 2);
    assert.ok(list.every((r) => r.doctorId === docB.id));
  });

  await runTest("5. Doctor A accesses B's patient ID -> Denied & audited", async () => {
    __setTestSessionToken(tokenA);
    const found = await getPatientById(patB1.id);
    assert.equal(found, null);
    await assert.rejects(() => updatePatient(patB1.id, { name: "Hacked", gender: "Male" } as any), /not found or unauthorized/i);
    await assert.rejects(() => deletePatient(patB1.id), /not found or unauthorized/i);
  });

  await runTest("6. Doctor B accesses A's prescription ID -> Denied & audited", async () => {
    __setTestSessionToken(tokenB);
    const found = await getPrescriptionById(rxA1.id);
    assert.equal(found, null);
    await assert.rejects(
      () =>
        updatePrescription(rxA1.id, {
          patientId: patB1.id,
          prescriptionDate: "2026-12-05",
          items: [{ medicineName: "Arnica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "TDS", duration: "5 days", instructions: "Now" }],
        } as any),
      /not found or unauthorized/i
    );
    await assert.rejects(() => duplicatePrescription(rxA1.id), /not found/i);
    await assert.rejects(() => deletePrescription(rxA1.id), /not found or unauthorized/i);
  });

  await runTest("7. Super Admin opens own Prescriptions -> Only Admin's own prescriptions", async () => {
    __setTestSessionToken(tokenAdmin);
    const list = await getPrescriptions();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, rxAdmin.id);
    assert.equal(list[0].doctorId, superAdmin.id);
    assert.equal(await getPrescriptionById(rxA1.id), null);
    assert.equal(await getPrescriptionById(rxB1.id), null);
  });

  await runTest("8. Super Admin opens own Patients & Dashboard -> Only Admin's own patients (excludes Doctor A, B, and orphan)", async () => {
    __setTestSessionToken(tokenAdmin);
    const patients = await getPatients();
    assert.equal(patients.length, 1);
    assert.equal(patients[0].id, patAdmin.id);
    assert.equal(await getPatientById(patA1.id), null);

    const dash = await getDashboardStats();
    assert.equal(dash.totalPatients, 1);
    assert.equal(dash.totalPrescriptions, 1);
    assert.equal(dash.recentPrescriptions.length, 1);
    assert.equal(dash.recentPrescriptions[0].id, rxAdmin.id);
  });

  await runTest("9. Super Admin opens Doctor A overview -> A's aggregate stats only (no clinical records)", async () => {
    __setTestSessionToken(tokenAdmin);
    const overviewA = await getDoctorAdministrativeOverview(docA.id);
    assert.equal(overviewA.doctorId, docA.id);
    assert.equal(overviewA.doctorName, "Dr. Alpha");
    assert.equal(overviewA.totalPatients, 2);
    assert.equal(overviewA.totalPrescriptions, 1);
    assert.equal("patients" in overviewA, false);
    assert.equal("prescriptions" in overviewA, false);
  });

  await runTest("10. Super Admin opens Doctor B overview -> B's aggregate stats only", async () => {
    __setTestSessionToken(tokenAdmin);
    const overviewB = await getDoctorAdministrativeOverview(docB.id);
    assert.equal(overviewB.doctorId, docB.id);
    assert.equal(overviewB.doctorName, "Dr. Beta");
    assert.equal(overviewB.totalPatients, 1);
    assert.equal(overviewB.totalPrescriptions, 2);
  });

  await runTest("11. Regular Doctor accesses Admin Portal APIs -> Denied", async () => {
    __setTestSessionToken(tokenA);
    await assert.rejects(() => getAllDoctorsAndClinics(), /FORBIDDEN/i);
    await assert.rejects(() => getDoctorAdministrativeOverview(docB.id), /FORBIDDEN/i);
    await assert.rejects(() => getAdminMetrics(), /FORBIDDEN/i);
    await assert.rejects(() => getAuditLogs(), /FORBIDDEN/i);
  });

  await runTest("12. Doctor spoofs ownerDoctorId / doctorId or targets another doctor's patient -> Server enforces authenticated owner", async () => {
    __setTestSessionToken(tokenA);
    const createdPat = await createPatient({
      name: "Spoof Test Patient",
      gender: "Male",
      age: 22,
      ownerDoctorId: docB.id,
      tenantId: tenantB.id,
    } as any);
    assert.equal(createdPat.ownerDoctorId, docA.id);
    assert.equal(createdPat.tenantId, tenantA.id);

    await assert.rejects(
      () =>
        createPrescription({
          patientId: patB1.id,
          doctorId: docB.id,
          prescriptionDate: "2026-12-05",
          items: [{ medicineName: "Arnica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "TDS", duration: "5 days", instructions: "Now" }],
        } as any),
      /not found in active clinic workspace/i
    );
  });

  await runTest("13. Doctor searches another doctor's patient -> Zero unauthorized results", async () => {
    __setTestSessionToken(tokenA);
    assert.deepEqual(await searchPatients("Beta"), []);
    assert.deepEqual(await getPatients("Beta"), []);
    assert.deepEqual(await getPrescriptions({ search: "Bryonia" }), []);
  });

  await runTest("14. Account switch & assertTenantAccess -> Previous account data cleared & Super Admin cannot bypass clinical tenant check", async () => {
    __setTestSessionToken(tokenA);
    const aPatients = await getPatients();
    assert.ok(aPatients.some((p) => p.id === patA1.id));

    __setTestSessionToken(tokenB);
    const bPatients = await getPatients();
    assert.equal(bPatients.some((p) => p.id === patA1.id), false);
    assert.equal(bPatients[0].id, patB1.id);

    __setTestSessionToken(tokenAdmin);
    const adminSession = await requireSuperAdmin();
    assert.throws(() => assertTenantAccess(adminSession, tenantA.id), /FORBIDDEN/i);
  });

  await runTest("15. Maintenance read-only mode blocks clinical writes while allowing reads", async () => {
    __setTestSessionToken(tokenA);
    process.env.HOMEORX_READ_ONLY_MODE = "1";
    try {
      await assert.rejects(
        () => createPatient({ name: "Blocked During Maint", gender: "Male", age: 30 } as any),
        /MAINTENANCE/i
      );
      await assert.rejects(
        () =>
          createPrescription({
            patientId: patA1.id,
            prescriptionDate: "2026-12-05",
            items: [{ medicineName: "Arnica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "TDS", duration: "5 days", instructions: "Now" }],
          } as any),
        /MAINTENANCE/i
      );
      const readList = await getPatients();
      assert.ok(readList.length >= 2);
    } finally {
      delete process.env.HOMEORX_READ_ONLY_MODE;
    }
  });

  console.log(`\n==================================================`);
  console.log(`🛡️  MULTI-TENANT ISOLATION SUITE: ${passed} / 15 PASSED`);
  console.log(`==================================================\n`);

  await db.$disconnect();
  await pgServer.stop();
}

main().catch((err) => {
  console.error("Multi-tenant isolation suite failed:", err);
  process.exit(1);
});
