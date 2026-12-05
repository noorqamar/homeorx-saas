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
  const { importQuickPrescriberDataset } = await import("../src/lib/quick-prescriber-import");
  const { suggestQuickPrescriberForComplaints } = await import(
    "../src/app/actions/quick-prescriber"
  );

  await db.repertoryRubric.create({
    data: {
      section: "Head",
      rubric: "HEAD - PAIN - morning",
      source: "Kent Repertory",
      relatedMedicines: "Nux-v. (3)",
    },
  });

  const tenant = await db.tenant.create({
    data: { id: "tenant-match-1", name: "Match Clinic", clinicName: "Match Clinic", accountStatus: "active" },
  });
  const doc = await db.doctor.create({
    data: {
      tenantId: tenant.id,
      email: "match@clinic.test",
      firebaseUid: "uid-match-1",
      name: "Dr. Match",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });
  const token = signSessionToken({
    doctorId: doc.id,
    tenantId: doc.tenantId,
    role: "DOCTOR",
    email: doc.email,
    name: doc.name,
    firebaseUid: doc.firebaseUid!,
    tokenVersion: 1,
    mfaVerified: true,
    iat: Date.now(),
    exp: Date.now() + 3600_000,
  });

  await importQuickPrescriberDataset();

  await runTest("1. Unauthenticated caller is rejected", async () => {
    __setTestSessionToken(null);
    await assert.rejects(
      () => suggestQuickPrescriberForComplaints(["Headache"]),
      /UNAUTHORIZED/
    );
  });

  await runTest("2. Exact match, partial match, alias match, and no-match behave accurately", async () => {
    __setTestSessionToken(token);

    const exactRes = await suggestQuickPrescriberForComplaints(["Sciatica"]);
    assert.equal(exactRes.perComplaint.length, 1);
    assert.equal(exactRes.perComplaint[0].matches[0].matchType, "EXACT");
    assert.equal(exactRes.perComplaint[0].matches[0].entry.symptom, "Sciatica");

    const partialRes = await suggestQuickPrescriberForComplaints(["Migraine"]);
    assert.equal(partialRes.perComplaint[0].matches.length, 3);
    assert.ok(partialRes.perComplaint[0].matches.every((m) => m.matchType === "PARTIAL"));

    const aliasRes = await suggestQuickPrescriberForComplaints(["Hair fall"]);
    assert.ok(aliasRes.perComplaint[0].matches.some((m) => m.matchType === "ALIAS" && m.entry.symptom === "Alopecia"));

    const noMatchRes = await suggestQuickPrescriberForComplaints(["NonexistentConditionXYZ"]);
    assert.equal(noMatchRes.perComplaint.length, 1);
    assert.equal(noMatchRes.perComplaint[0].matches.length, 0);
    assert.equal(noMatchRes.totalMatches, 0);
  });

  await runTest("3. Multiple complaints (Vomiting + Headache) return separate groups and cross-reference shared remedies", async () => {
    __setTestSessionToken(token);

    const res = await suggestQuickPrescriberForComplaints(["Vomiting", "Headache"]);
    assert.equal(res.perComplaint.length, 2);
    assert.equal(res.perComplaint[0].complaint, "Vomiting");
    assert.equal(res.perComplaint[1].complaint, "Headache");
    assert.ok(res.perComplaint[0].matches.length >= 1);
    assert.ok(res.perComplaint[1].matches.length >= 1);
    assert.equal(res.hasDirectCombinedEntry, false);

    // Removing Vomiting leaves only Headache
    const afterRemove = await suggestQuickPrescriberForComplaints(["Headache"]);
    assert.equal(afterRemove.perComplaint.length, 1);
    assert.equal(afterRemove.perComplaint[0].complaint, "Headache");
  });

  await runTest("4. Combined source entry is detected only when actually present in book (Vomiting + Diarrhea)", async () => {
    __setTestSessionToken(token);

    const res = await suggestQuickPrescriberForComplaints(["Vomiting", "Diarrhea"]);
    assert.equal(res.hasDirectCombinedEntry, true);
    assert.ok(
      res.combinedEntries.some((e) => e.symptom.includes("Vomit and diarrhea (simultaneous)"))
    );
    assert.ok(res.sharedRemedies.some((sr) => sr.remedyName.toLowerCase() === "china"));

    // Kent Repertory untouched
    assert.equal(await db.repertoryRubric.count(), 1);
  });

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Smart Chief Complaint matching tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
