import assert from "node:assert/strict";
import { startEphemeralPostgres } from "./helpers/pg-test-server";

(process.env as Record<string, string | undefined>).NODE_ENV = "test";
process.env.HOMEORX_TEST_HARNESS = "1";
process.env.AUTH_SECRET =
  "test-suite-cryptographic-auth-secret-key-at-least-64-characters-long";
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
    ALLOWED_PRESCRIPTION_LAYOUTS,
    PRESCRIPTION_LAYOUTS,
    isValidPrescriptionLayout,
    normalizePrescriptionLayout,
    resolveDoctorDefaultLayout,
    resolveHistoricalPrescriptionLayout,
  } = await import("../src/components/prescription-templates/template-presets");
  const { normalizePrescriptionData } = await import(
    "../src/components/prescription-templates/layouts/shared"
  );
  const {
    getClinicProfile,
    getDoctorPrescriptionLayoutPreference,
    updateDoctorPrescriptionLayout,
  } = await import("../src/app/actions/clinic");
  const { createPrescription, getPrescriptionById } = await import(
    "../src/app/actions/prescriptions"
  );

  // Seed shared clinic tenant with two independent doctors
  const clinicTenant = await db.tenant.create({
    data: {
      id: "tenant-layouts-1",
      name: "Shared Homeopathy Clinic",
      clinicName: "Shared Homeopathy Clinic",
      templatePreset: "classic-blue",
      accountStatus: "active",
    },
  });

  const doc1 = await db.doctor.create({
    data: {
      tenantId: clinicTenant.id,
      email: "doc1-layout@clinic.test",
      firebaseUid: "uid-layout-doc1",
      name: "Dr. One",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const doc2 = await db.doctor.create({
    data: {
      tenantId: clinicTenant.id,
      email: "doc2-layout@clinic.test",
      firebaseUid: "uid-layout-doc2",
      name: "Dr. Two",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const patient1 = await db.patient.create({
    data: {
      tenantId: clinicTenant.id,
      ownerDoctorId: doc1.id,
      patientNumber: "PAT-00001",
      name: "Muhammad Abdullah bin Tariq Al-Qureshi",
      gender: "Male",
      age: 42,
      phone: "0300-1112233",
    },
  });

  const makeToken = (doc: typeof doc1) =>
    signSessionToken({
      firebaseUid: doc.firebaseUid!,
      email: doc.email,
      name: doc.name,
      role: "DOCTOR",
      tenantId: doc.tenantId,
      doctorId: doc.id,
      tokenVersion: doc.tokenVersion,
      mfaVerified: true,
      iat: Date.now(),
      exp: Date.now() + 60 * 60 * 1000,
    });

  const doc1Token = makeToken(doc1);
  const doc2Token = makeToken(doc2);

  await runTest("1. Five distinct canonical layouts & backward-compatible normalization", async () => {
    assert.equal(PRESCRIPTION_LAYOUTS.length, 5);
    assert.deepEqual(ALLOWED_PRESCRIPTION_LAYOUTS, [
      "classic-blue",
      "elegant-green",
      "modern-purple",
      "luxury-gold",
      "minimal-bw",
    ]);
    assert.equal(isValidPrescriptionLayout("classic-blue"), true);
    assert.equal(isValidPrescriptionLayout("minimal-bw"), true);
    assert.equal(isValidPrescriptionLayout("unknown-layout"), false);

    // Legacy defaults map safely to Layout 1 ("classic-blue")
    assert.equal(normalizePrescriptionLayout(null), "classic-blue");
    assert.equal(normalizePrescriptionLayout("sage"), "classic-blue");
    assert.equal(normalizePrescriptionLayout("clinical"), "classic-blue");
    assert.equal(normalizePrescriptionLayout("floral"), "luxury-gold");
    assert.equal(normalizePrescriptionLayout("minimal"), "minimal-bw");
  });

  await runTest("2. Selection hierarchy (Doctor > Clinic > Layout 1) & multi-doctor isolation", async () => {
    // Initially neither doctor has a preference; clinic is classic-blue
    __setTestSessionToken(doc1Token);
    const pref1Initial = await getDoctorPrescriptionLayoutPreference();
    assert.equal(pref1Initial.doctorLayout, null);
    assert.equal(pref1Initial.effectiveLayout, "classic-blue");

    // Clinic default fallback works when doctor has no preference
    await db.tenant.update({
      where: { id: clinicTenant.id },
      data: { templatePreset: "luxury-gold" },
    });
    const pref1ClinicFallback = await getDoctorPrescriptionLayoutPreference();
    assert.equal(pref1ClinicFallback.effectiveLayout, "luxury-gold");

    // Doctor 1 saves "elegant-green"; Doctor 2 remains untouched (still clinic fallback "luxury-gold")
    const saved1 = await updateDoctorPrescriptionLayout("elegant-green");
    assert.equal(saved1.prescriptionLayout, "elegant-green");

    const profile1 = await getClinicProfile();
    assert.equal(profile1.templatePreset, "elegant-green");
    assert.equal(profile1.doctorPrescriptionLayout, "elegant-green");

    __setTestSessionToken(doc2Token);
    const pref2 = await getDoctorPrescriptionLayoutPreference();
    assert.equal(pref2.doctorLayout, null);
    assert.equal(pref2.effectiveLayout, "luxury-gold");

    // Doctor 2 saves "minimal-bw"; Doctor 1 remains "elegant-green"
    await updateDoctorPrescriptionLayout("minimal-bw");
    __setTestSessionToken(doc1Token);
    const pref1After = await getDoctorPrescriptionLayoutPreference();
    assert.equal(pref1After.effectiveLayout, "elegant-green");

    // Invalid layout ID is rejected
    await assert.rejects(
      () => updateDoctorPrescriptionLayout("invalid-template-xyz"),
      /Invalid prescription layout/
    );
  });

  await runTest("3. Historical prescription protection & layout snapshot on creation", async () => {
    __setTestSessionToken(doc1Token);

    // Legacy prescription with layoutId = null always renders as Layout 1 ("classic-blue")
    const legacyRx = await db.prescription.create({
      data: {
        tenantId: clinicTenant.id,
        patientId: patient1.id,
        doctorId: doc1.id,
        prescriptionNumber: "RX-2026-900001",
        chiefComplaint: "Legacy Headache",
        layoutId: null,
      },
    });
    assert.equal(
      resolveHistoricalPrescriptionLayout({ prescriptionLayoutId: legacyRx.layoutId }),
      "classic-blue"
    );

    // New prescription created while Doctor 1 prefers "elegant-green"
    const rxGreen = await createPrescription({
      patientId: patient1.id,
      prescriptionDate: new Date().toISOString().split("T")[0],
      chiefComplaint: "Migraine\nVertigo",
      symptoms: "Throbbing pain worse from sunlight",
      clinicalNotes: "Acute migraine episode",
      generalInstructions: "Avoid strong odors\nRest well",
      followUpDays: 7,
      aggravatingFactors: [{ name: "Sunlight", category: "WEATHER", isCustom: false }],
      relievingFactors: [{ name: "Dark room", category: "ENVIRONMENT", isCustom: false }],
      investigations: [],
      items: [
        {
          medicineName: "Belladonna",
          potency: "200C",
          form: "Globules",
          dose: "4 pills",
          frequency: "Three times daily (TDS)",
          duration: "7 days",
          instructions: "Dissolve slowly on tongue before meals",
          sortOrder: 0,
        },
      ],
    });
    assert.equal(rxGreen.layoutId, "elegant-green");

    // Doctor 1 later changes default to "modern-purple"
    await updateDoctorPrescriptionLayout("modern-purple");

    // Old prescriptions retain their original layout snapshots
    const fetchedLegacy = await getPrescriptionById(legacyRx.id);
    const fetchedGreen = await getPrescriptionById(rxGreen.id);
    assert.equal(
      resolveHistoricalPrescriptionLayout({ prescriptionLayoutId: fetchedLegacy?.layoutId }),
      "classic-blue"
    );
    assert.equal(
      resolveHistoricalPrescriptionLayout({ prescriptionLayoutId: fetchedGreen?.layoutId }),
      "elegant-green"
    );

    // Temporary preview override works without mutating DB
    assert.equal(
      resolveHistoricalPrescriptionLayout({
        overrideLayout: "minimal-bw",
        prescriptionLayoutId: fetchedGreen?.layoutId,
      }),
      "minimal-bw"
    );
    assert.equal(fetchedGreen?.chiefComplaint, "Migraine\nVertigo");
  });

  await runTest("4. Normalization & multi-page pagination without hardcoded sample data", async () => {
    const emptyPatientData = normalizePrescriptionData({
      prescriptionDate: new Date().toISOString(),
      patient: { name: "Amina Bibi" },
      tenant: { clinicName: "Al-Shifa Homeo" },
      doctor: { name: "Dr. One" },
      items: Array.from({ length: 7 }, (_, i) => ({
        medicineName: `Remedy ${i + 1} Long Botanical Name`,
        potency: "30C",
        dose: "5 drops",
        frequency: "BD",
        duration: "10 days",
        instructions: "Take 15 minutes before meals with lukewarm water",
      })),
    });

    assert.equal(emptyPatientData.patientName, "Amina Bibi");
    assert.equal(emptyPatientData.patientPhone, "—");
    assert.equal(emptyPatientData.clinicTheme.logoUrl, "");
    assert.equal(emptyPatientData.clinicTheme.digitalSignature, "");
    assert.equal(emptyPatientData.pages.length, 2); // 5 on page 1, 2 on page 2
    assert.equal(emptyPatientData.pages[0].length, 5);
    assert.equal(emptyPatientData.pages[1].length, 2);
  });

  // Verify resolveDoctorDefaultLayout hierarchy directly
  assert.equal(
    resolveDoctorDefaultLayout({ doctorLayout: null, clinicLayout: null }),
    "classic-blue"
  );

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Prescription Layout tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
