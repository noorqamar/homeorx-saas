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
  const {
    LETTERHEAD_COLOR_PALETTE,
    DEFAULT_LETTERHEAD_COLOR,
    resolveLetterheadBackgroundColor,
  } = await import("../src/lib/letterhead-colors");
  const { getClinicProfile, updateClinicProfile } = await import("../src/app/actions/clinic");
  const { createPatient } = await import("../src/app/actions/patients");
  const { createPrescription, getPrescriptionById } = await import("../src/app/actions/prescriptions");

  const adminTenant = await db.tenant.create({
    data: {
      id: "tenant-superadmin",
      name: "Admin Clinic",
      clinicName: "Admin Clinic",
      logo: "data:image/png;base64,ADMIN_LOGO_AAA",
      accentColor: "#EAF7EF",
      accountStatus: "active",
    },
  });
  const superAdmin = await db.doctor.create({
    data: {
      tenantId: adminTenant.id,
      email: "ch.noorulqamar@gmail.com",
      googleEmail: "ch.noorulqamar@gmail.com",
      firebaseUid: "uid-admin",
      name: "Dr. Super Admin",
      role: "SUPER_ADMIN",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tenantA = await db.tenant.create({
    data: { name: "Clinic A", clinicName: "Clinic A", accountStatus: "active" },
  });
  const docA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doctora@test.com",
      firebaseUid: "uid-a",
      name: "Dr. Alpha",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tenantB = await db.tenant.create({
    data: { name: "Clinic B", clinicName: "Clinic B", accountStatus: "active" },
  });
  const docB = await db.doctor.create({
    data: {
      tenantId: tenantB.id,
      email: "doctorb@test.com",
      firebaseUid: "uid-b",
      name: "Dr. Beta",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tenantNoLogo = await db.tenant.create({
    data: { name: "Clinic No Logo", clinicName: "Clinic No Logo", accountStatus: "active" },
  });
  const docNoLogo = await db.doctor.create({
    data: {
      tenantId: tenantNoLogo.id,
      email: "nologo@test.com",
      firebaseUid: "uid-nologo",
      name: "Dr. Plain",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const makeToken = (doc: any) =>
    signSessionToken({
      doctorId: doc.id,
      tenantId: doc.tenantId,
      email: doc.email,
      name: doc.name,
      role: doc.role,
      firebaseUid: doc.firebaseUid,
      tokenVersion: 1,
      mfaVerified: true,
      iat: Date.now(),
      exp: Date.now() + 3600_000,
    });

  const tokenAdmin = makeToken(superAdmin);
  const tokenA = makeToken(docA);
  const tokenB = makeToken(docB);
  const tokenNoLogo = makeToken(docNoLogo);

  console.log("\nRunning Tenant-Specific Branding & Letterhead Color Tests...\n");

  await runTest("1. Light color palette contains all 10 required colors and defaults legacy/empty to White (#FFFFFF)", async () => {
    assert.equal(LETTERHEAD_COLOR_PALETTE.length, 10);
    assert.equal(resolveLetterheadBackgroundColor(null), DEFAULT_LETTERHEAD_COLOR);
    assert.equal(resolveLetterheadBackgroundColor("#059669"), "#FFFFFF");
    assert.equal(resolveLetterheadBackgroundColor("#eaf3ff"), "#EAF3FF");
    assert.equal(resolveLetterheadBackgroundColor("#fceef2"), "#FCEEF2");
  });

  await runTest("2. Tenant A saves Logo A + Light Blue (#EAF3FF) and renders it on prescriptions", async () => {
    __setTestSessionToken(tokenA);
    await updateClinicProfile({
      name: "Dr. Alpha",
      clinicName: "Alpha Homeopathic Clinic",
      logo: "data:image/png;base64,LOGO_TENANT_A",
      accentColor: "#EAF3FF",
      templatePreset: "sage",
      showQrCode: true,
    } as any);
    const pat = await createPatient({ name: "Ali A", gender: "Male", age: 30 } as any);
    const rx = await createPrescription({
      patientId: pat.id,
      prescriptionDate: "2026-12-05",
      items: [{ medicineName: "Arnica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "TDS", duration: "5 days", instructions: "Now" }],
    } as any);
    const loaded = await getPrescriptionById(rx.id);
    assert.equal(loaded?.tenant?.logo, "data:image/png;base64,LOGO_TENANT_A");
    assert.equal(loaded?.tenant?.accentColor, "#EAF3FF");
  });

  await runTest("3. Tenant B saves Logo B + Light Pink (#FCEEF2) independently without affecting Tenant A or Super Admin", async () => {
    __setTestSessionToken(tokenB);
    await updateClinicProfile({
      name: "Dr. Beta",
      clinicName: "Beta Homeopathic Clinic",
      logo: "data:image/png;base64,LOGO_TENANT_B",
      accentColor: "#FCEEF2",
      templatePreset: "sage",
      showQrCode: true,
    } as any);
    const pat = await createPatient({ name: "Sara B", gender: "Female", age: 28 } as any);
    const rx = await createPrescription({
      patientId: pat.id,
      prescriptionDate: "2026-12-05",
      items: [{ medicineName: "Pulsatilla", potency: "200C", form: "Globules", dose: "4 pills", frequency: "OD", duration: "7 days", instructions: "Morning" }],
    } as any);
    const loadedB = await getPrescriptionById(rx.id);
    assert.equal(loadedB?.tenant?.logo, "data:image/png;base64,LOGO_TENANT_B");
    assert.equal(loadedB?.tenant?.accentColor, "#FCEEF2");

    __setTestSessionToken(tokenA);
    const profileA = await getClinicProfile();
    assert.equal(profileA.logo, "data:image/png;base64,LOGO_TENANT_A");
    assert.equal(profileA.accentColor, "#EAF3FF");

    __setTestSessionToken(tokenAdmin);
    const profileAdmin = await getClinicProfile();
    assert.equal(profileAdmin.logo, "data:image/png;base64,ADMIN_LOGO_AAA");
    assert.equal(profileAdmin.accentColor, "#EAF7EF");
  });

  await runTest("4. Tenant without a logo never falls back to Super Admin logo and defaults to White (#FFFFFF)", async () => {
    __setTestSessionToken(tokenNoLogo);
    const profile = await getClinicProfile();
    assert.equal(profile.logo, null);
    assert.equal(profile.accentColor, "#FFFFFF");

    await updateClinicProfile({
      name: "Dr. Plain",
      clinicName: "Plain Clinic",
      logo: "",
      accentColor: "#FFF7E8",
      templatePreset: "sage",
      showQrCode: true,
    } as any);
    const pat = await createPatient({ name: "Zaid C", gender: "Male", age: 22 } as any);
    const rx = await createPrescription({
      patientId: pat.id,
      prescriptionDate: "2026-12-05",
      items: [{ medicineName: "Nux Vomica", potency: "30C", form: "Globules", dose: "4 pills", frequency: "HS", duration: "5 days", instructions: "Night" }],
    } as any);
    const loaded = await getPrescriptionById(rx.id);
    assert.equal(loaded?.tenant?.logo, null);
    assert.equal(loaded?.tenant?.accentColor, "#FFF7E8");
  });

  console.log(`\n==================================================`);
  console.log(`🎨 TENANT BRANDING TESTS: ${passed} / 4 PASSED`);
  console.log(`==================================================\n`);

  await db.$disconnect();
  await pgServer.stop();
}

main().catch((err) => {
  console.error("Tenant branding tests failed:", err);
  process.exit(1);
});
