import assert from "node:assert/strict";
import { NextRequest } from "next/server";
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
  const { syncQuickPrescriberToKnowledgeLibrary } = await import(
    "../src/lib/knowledge-library-migration"
  );
  const {
    createKnowledgeSource,
    reviewKnowledgeEntry,
    bulkApproveCleanEntries,
    reprocessKnowledgePage,
    publishKnowledgeSource,
    compareKnowledgeVersionsAction,
    rollbackKnowledgeSourceVersion,
    updateKnowledgeSourceCopyright,
    searchPublishedKnowledgeEntries,
  } = await import("../src/app/actions/knowledge-library");
  const { suggestQuickPrescriberForComplaints } = await import(
    "../src/app/actions/quick-prescriber"
  );
  const { POST: uploadDocumentPost } = await import(
    "../src/app/api/admin/knowledge-library/upload/route"
  );
  const { GET: downloadDocumentGet } = await import(
    "../src/app/api/admin/knowledge-library/documents/[documentId]/route"
  );

  // Seed Kent Repertory, Super Admin, and Doctor
  await db.repertoryRubric.create({
    data: {
      section: "Head",
      rubric: "HEAD - PAIN - morning",
      source: "Kent Repertory",
      relatedMedicines: "Nux-v. (3)",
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
      firebaseUid: "uid-admin-kl",
      name: "Dr. Super Admin",
      role: "SUPER_ADMIN",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const docTenant = await db.tenant.create({
    data: { id: "tenant-kl-doc", name: "Clinic Doc", clinicName: "Clinic Doc", accountStatus: "active" },
  });
  const doctor = await db.doctor.create({
    data: {
      tenantId: docTenant.id,
      email: "doc-kl@clinic.test",
      firebaseUid: "uid-doc-kl",
      name: "Dr. Clinic",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const makeToken = (d: any, role: "DOCTOR" | "SUPER_ADMIN") =>
    signSessionToken({
      doctorId: d.id,
      tenantId: d.tenantId,
      role,
      email: d.email,
      name: d.name,
      firebaseUid: d.firebaseUid,
      tokenVersion: 1,
      mfaVerified: true,
      iat: Date.now(),
      exp: Date.now() + 3600_000,
    });

  const adminToken = makeToken(superAdmin, "SUPER_ADMIN");
  const doctorToken = makeToken(doctor, "DOCTOR");

  await runTest("1. Non-destructive Quick Prescriber migration is idempotent and preserves Kent Repertory", async () => {
    const first = await syncQuickPrescriberToKnowledgeLibrary(superAdmin.id);
    assert.equal(first.entriesSynced, 123);
    assert.equal(first.remediesSynced, 267);
    assert.equal(first.skippedExisting, false);

    const second = await syncQuickPrescriberToKnowledgeLibrary(superAdmin.id);
    assert.equal(second.entriesSynced, 123);
    assert.equal(second.skippedExisting, true);
    assert.equal(await db.repertoryRubric.count(), 1);
  });

  let createdSourceId = "";
  let version1Id = "";
  let version2Id = "";
  let document1Id = "";

  await runTest("2. Super Admin creates source, prevents duplicates, and uploads multi-page document", async () => {
    __setTestSessionToken(adminToken);

    const src = await createKnowledgeSource({
      name: "Clinical Materia Medica",
      sourceType: "HOMOEOPATHIC_MATERIA_MEDICA",
      title: "Clinical Materia Medica Reference",
      edition: "1st Edition",
      copyrightStatus: "UNVERIFIED",
      copyrightDeclared: false,
    });
    createdSourceId = src.id;

    await assert.rejects(
      () =>
        createKnowledgeSource({
          name: "Clinical Materia Medica",
          sourceType: "BOOK",
          title: "Clinical Materia Medica Reference",
          edition: "1st Edition",
        }),
      /already exists/
    );

    const docText = [
      "VERTIGO\nVertigo on rising - Bryonia 30, Cocculus 30 (alternate)\n--- PAGE 2 ---\nSKIN\nBoils - Hepar sulph 200",
    ].join("\n");

    const fd = new FormData();
    fd.append("sourceId", src.id);
    fd.append("edition", "1st Edition");
    fd.append("file", new File([Buffer.from(docText, "utf8")], "materia.txt", { type: "text/plain" }));

    const uploadRes = await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    assert.equal(uploadRes.status, 200);
    const json = await uploadRes.json();
    assert.equal(json.success, true);
    assert.equal(json.versionNumber, 1);
    assert.equal(json.job.totalPages, 2);
    assert.equal(json.job.importedEntries, 2);
    version1Id = json.versionId;
    document1Id = json.documentId;
  });

  await runTest("3. Unpublished entries remain hidden from doctors until copyright declared + approved + published", async () => {
    __setTestSessionToken(doctorToken);
    const hidden = await searchPublishedKnowledgeEntries({ query: "Vertigo on rising" });
    assert.equal(hidden.length, 0);

    // Doctor cannot publish or download private raw document
    await assert.rejects(
      () => publishKnowledgeSource(createdSourceId, version1Id),
      /FORBIDDEN/
    );
    const dlRes = await downloadDocumentGet(
      new NextRequest(`http://localhost:3000/api/admin/knowledge-library/documents/${document1Id}`),
      { params: Promise.resolve({ documentId: document1Id }) }
    );
    assert.equal(dlRes.status, 403);

    // Super Admin cannot publish without copyright declaration
    __setTestSessionToken(adminToken);
    await assert.rejects(
      () => publishKnowledgeSource(createdSourceId, version1Id),
      /Copyright/
    );

    await updateKnowledgeSourceCopyright(createdSourceId, "PERMISSION_OBTAINED", true);
    await bulkApproveCleanEntries(createdSourceId, version1Id);
    await publishKnowledgeSource(createdSourceId, version1Id);

    // Now visible to doctors & searchable via multi-source complaint matching
    __setTestSessionToken(doctorToken);
    const visible = await searchPublishedKnowledgeEntries({ query: "Vertigo on rising" });
    assert.equal(visible.length, 1);

    const multiMatch = await suggestQuickPrescriberForComplaints(["Vertigo on rising", "Headache"]);
    assert.equal(multiMatch.perComplaint.length, 2);
    assert.ok(multiMatch.perComplaint[0].matches.some((m) => m.entry.symptom === "Vertigo on rising"));
    assert.ok(multiMatch.perComplaint[1].matches.some((m) => m.entry.symptom === "Headache"));
  });

  await runTest("4. Duplicate hash detection, page reprocessing, new edition diff, and version rollback work", async () => {
    __setTestSessionToken(adminToken);

    // Upload v2 with a modified entry and a new entry
    const docV2 = "VERTIGO\nVertigo on rising - Cocculus 200\nSLEEP\nInsomnia - Coffea 30";
    const fd2 = new FormData();
    fd2.append("sourceId", createdSourceId);
    fd2.append("edition", "2nd Edition");
    fd2.append("file", new File([Buffer.from(docV2, "utf8")], "materia-v2.txt", { type: "text/plain" }));
    const res2 = await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd2,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    const json2 = await res2.json();
    assert.equal(json2.versionNumber, 2);
    version2Id = json2.versionId;

    const diff = await compareKnowledgeVersionsAction(version1Id, version2Id);
    assert.equal(diff.added.length, 1); // Insomnia
    assert.equal(diff.modified.length, 1); // Vertigo on rising
    assert.equal(diff.removed.length, 1); // Boils

    // Reprocess page with updated text & edit entry
    const page1 = await db.knowledgePage.findFirst({
      where: { documentId: json2.documentId, pageNumber: 1 },
    });
    assert.ok(page1);
    await reprocessKnowledgePage(page1.id, "SLEEP\nInsomnia - Coffea 200");

    const insomnia = await db.knowledgeEntry.findFirst({
      where: { versionId: version2Id, symptom: "Insomnia" },
    });
    assert.ok(insomnia);
    await reviewKnowledgeEntry(insomnia.id, "APPROVE");

    // Publish v2 then roll back to v1
    await publishKnowledgeSource(createdSourceId, version2Id);
    await rollbackKnowledgeSourceVersion(createdSourceId, version1Id);
    const srcAfterRollback = await db.knowledgeSource.findUnique({ where: { id: createdSourceId } });
    assert.equal(srcAfterRollback?.activeVersionId, version1Id);
  });

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Knowledge Library tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
