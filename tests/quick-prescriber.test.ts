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
    QUICK_PRESCRIBER_ENTRIES,
    QUICK_PRESCRIBER_NOTICE,
    QUICK_PRESCRIBER_SOURCE_ID,
    QUICK_PRESCRIBER_SOURCE_NAME,
  } = await import("../src/lib/quick-prescriber-data");
  const { importQuickPrescriberDataset } = await import("../src/lib/quick-prescriber-import");
  const {
    searchQuickPrescriber,
    getQuickPrescriberCategories,
    adminReimportQuickPrescriber,
  } = await import("../src/app/actions/quick-prescriber");
  const { searchRepertoryRubrics } = await import("../src/app/actions/medicines");

  // Seed Kent Repertory sample & two tenants/doctors
  await db.repertoryRubric.create({
    data: {
      section: "Head",
      rubric: "HEAD - PAIN - morning",
      source: "Kent Repertory",
      relatedMedicines: "Nux-v. (3), Nat-m. (2)",
    },
  });

  const adminTenant = await db.tenant.create({
    data: {
      id: "tenant-superadmin",
      name: "Admin Clinic",
      clinicName: "Admin Clinic",
      accountStatus: "active",
    },
  });
  const superAdmin = await db.doctor.create({
    data: {
      tenantId: adminTenant.id,
      email: "ch.noorulqamar@gmail.com",
      firebaseUid: "uid-admin-qp",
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
    data: { id: "tenant-qp-a", name: "Clinic A", clinicName: "Clinic A", accountStatus: "active" },
  });
  const docA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doc-qp-a@clinic.test",
      firebaseUid: "uid-doc-qp-a",
      name: "Dr. Alpha",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tokenA = signSessionToken({
    doctorId: docA.id,
    tenantId: docA.tenantId,
    role: "DOCTOR",
    email: docA.email,
    name: docA.name,
    firebaseUid: docA.firebaseUid || undefined,
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  const tokenAdmin = signSessionToken({
    doctorId: superAdmin.id,
    tenantId: superAdmin.tenantId,
    role: "SUPER_ADMIN",
    email: superAdmin.email,
    name: superAdmin.name,
    firebaseUid: superAdmin.firebaseUid || undefined,
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  await runTest("1. Dataset covers pages 3-12, preserves all entries, and never includes author name", async () => {
    const pages = Array.from(new Set(QUICK_PRESCRIBER_ENTRIES.map((e) => e.sourcePage))).sort(
      (a, b) => a - b
    );
    assert.deepEqual(pages, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.ok(QUICK_PRESCRIBER_ENTRIES.length >= 115);
    const serialized = JSON.stringify(QUICK_PRESCRIBER_ENTRIES) + QUICK_PRESCRIBER_NOTICE;
    assert.equal(serialized.toLowerCase().includes("kanodia"), false);
  });

  await runTest("2. Idempotent import persists entries without duplicates and leaves Kent Repertory untouched", async () => {
    const first = await importQuickPrescriberDataset();
    assert.equal(first.entriesCount, QUICK_PRESCRIBER_ENTRIES.length);
    assert.equal(first.skippedExisting, false);

    const second = await importQuickPrescriberDataset();
    assert.equal(second.entriesCount, QUICK_PRESCRIBER_ENTRIES.length);
    assert.equal(second.remediesCount, first.remediesCount);
    assert.equal(second.skippedExisting, true);

    const forceReimport = await importQuickPrescriberDataset({ force: true });
    assert.equal(forceReimport.entriesCount, QUICK_PRESCRIBER_ENTRIES.length);
    assert.equal(forceReimport.remediesCount, first.remediesCount);

    const kentCount = await db.repertoryRubric.count();
    assert.equal(kentCount, 1);

    console.log(
      `   📊 Stats -> Entries: ${forceReimport.entriesCount}, Remedy Mentions: ${forceReimport.remediesCount}, Distinct Remedies: ${forceReimport.distinctRemediesCount}`
    );
  });

  await runTest("3. Unauthenticated callers are blocked from Quick Prescriber actions", async () => {
    __setTestSessionToken(null);
    await assert.rejects(() => searchQuickPrescriber({ query: "Fever" }), /UNAUTHORIZED/);
    await assert.rejects(() => getQuickPrescriberCategories(), /UNAUTHORIZED/);
  });

  await runTest("4. Doctor searches by symptom, category, remedy, potency, and preserves alternatives/sequence", async () => {
    __setTestSessionToken(tokenA);

    const measles = await searchQuickPrescriber({ query: "Measles" });
    assert.equal(measles.length, 1);
    assert.equal(measles[0].sourceId, QUICK_PRESCRIBER_SOURCE_ID);
    assert.equal(measles[0].sourceName, QUICK_PRESCRIBER_SOURCE_NAME);
    assert.equal(measles[0].sourcePage, 3);
    assert.equal(measles[0].remedies.length, 4);
    assert.deepEqual(
      measles[0].remedies.map((r) => r.combinationGroup),
      [1, 1, 2, 2]
    );

    const sciatica = await searchQuickPrescriber({ query: "Sciatica" });
    assert.equal(sciatica.length, 3);
    const sciaticaEntry = sciatica.find((e) => e.symptom === "Sciatica");
    assert.ok(sciaticaEntry && sciaticaEntry.remedies.length === 3);

    const cantharis = await searchQuickPrescriber({ query: "Cantharis" });
    assert.ok(cantharis.length >= 3);

    const m1Potency = await searchQuickPrescriber({ query: "1M" });
    assert.ok(m1Potency.length >= 5);

    const cats = await getQuickPrescriberCategories();
    assert.ok(cats.includes("Problems of Childhood"));
    assert.ok(cats.includes("Emergencies"));
    assert.ok(cats.includes("Skin"));

    // Kent Repertory search remains intact and separate
    const kent = await searchRepertoryRubrics("HEAD", "Head");
    assert.equal(kent.length, 1);
    assert.equal(kent[0].source, "Kent Repertory");
  });

  await runTest("5. Regular doctor cannot re-import dataset; Super Admin can", async () => {
    __setTestSessionToken(tokenA);
    await assert.rejects(() => adminReimportQuickPrescriber(), /FORBIDDEN/);

    __setTestSessionToken(tokenAdmin);
    const stats = await adminReimportQuickPrescriber();
    assert.equal(stats.entriesCount, QUICK_PRESCRIBER_ENTRIES.length);
  });

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Quick Prescriber tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
