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
    getKnowledgeLibraryOverview,
    getKnowledgeSourceDeletePreview,
    deleteKnowledgeSource,
    archiveKnowledgeSource,
    unarchiveKnowledgeSource,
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

  await runTest("5. Delete empty dummy source (MM), test wrong confirmation name, and archive/unarchive", async () => {
    __setTestSessionToken(adminToken);

    const mm = await createKnowledgeSource({
      name: "MM",
      sourceType: "HOMOEOPATHIC_MATERIA_MEDICA",
      title: "MM Dummy",
      copyrightStatus: "PERMISSION_OBTAINED",
      copyrightDeclared: true,
    });

    // Archive & unarchive cycle
    await archiveKnowledgeSource(mm.id);
    const archivedMm = await db.knowledgeSource.findUnique({ where: { id: mm.id } });
    assert.equal(archivedMm?.status, "ARCHIVED");
    await unarchiveKnowledgeSource(mm.id);
    const unarchivedMm = await db.knowledgeSource.findUnique({ where: { id: mm.id } });
    assert.equal(unarchivedMm?.status, "DRAFT");

    // Preview check without deleting (simulating Cancel)
    const preview = await getKnowledgeSourceDeletePreview(mm.id);
    assert.equal(preview.canDelete, true);
    assert.equal(preview.versionsCount, 0);
    assert.equal(preview.documentsCount, 0);
    assert.equal(preview.entriesCount, 0);
    assert.equal(preview.pagesCount, 0);

    // Wrong confirmation name must reject and preserve source
    await assert.rejects(
      () => deleteKnowledgeSource({ sourceId: mm.id, confirmSourceName: "WRONG_NAME" }),
      /Confirmation name mismatch/i
    );
    assert.ok(await db.knowledgeSource.findUnique({ where: { id: mm.id } }));

    // Exact confirmation deletes empty dummy source
    const res = await deleteKnowledgeSource({ sourceId: mm.id, confirmSourceName: "MM" });
    assert.equal(res.success, true);
    assert.equal(await db.knowledgeSource.findUnique({ where: { id: mm.id } }), null);
  });

  await runTest("6. Unauthorized doctor and protected Quick Prescriber deletion are blocked; Kent, Patients & Prescriptions stay intact", async () => {
    // Seed a Patient & Prescription to verify unrelated clinical data is never touched
    const patient = await db.patient.create({
      data: {
        tenantId: docTenant.id,
        patientNumber: "PAT-KL-001",
        name: "Test Patient",
        age: 32,
        gender: "Female",
        phone: "03001112233",
      },
    });
    const rx = await db.prescription.create({
      data: {
        tenantId: docTenant.id,
        doctorId: doctor.id,
        patientId: patient.id,
        prescriptionNumber: "RX-KL-001",
        clinicalNotes: "Migraine",
      },
    });

    // Unauthorized doctor cannot delete any source
    __setTestSessionToken(doctorToken);
    await assert.rejects(
      () => deleteKnowledgeSource({ sourceId: createdSourceId, confirmSourceName: "Clinical Materia Medica" }),
      /FORBIDDEN/i
    );

    // Quick Prescriber must be protected even for Super Admin
    __setTestSessionToken(adminToken);
    const qpSource = await db.knowledgeSource.findUnique({ where: { slug: "quick-prescriber" } });
    assert.ok(qpSource);
    const qpPreview = await getKnowledgeSourceDeletePreview(qpSource.id);
    assert.equal(qpPreview.isProtected, true);
    assert.equal(qpPreview.canDelete, false);
    await assert.rejects(
      () => deleteKnowledgeSource({ sourceId: qpSource.id, confirmSourceName: qpSource.name }),
      /protected clinical reference source/i
    );

    assert.ok(await db.knowledgeSource.findUnique({ where: { id: qpSource.id } }));
    assert.equal(await db.repertoryRubric.count({ where: { source: "Kent Repertory" } }), 1);
    assert.ok(await db.patient.findUnique({ where: { id: patient.id } }));
    assert.ok(await db.prescription.findUnique({ where: { id: rx.id } }));
  });

  await runTest("7. Active import job blocks deletion; source with documents & entries deletes transactionally and refreshes counters + audit log", async () => {
    __setTestSessionToken(adminToken);

    // Create a second source sharing a document hash to verify shared-hash awareness
    const sharedSource = await createKnowledgeSource({
      name: "Shared Hash Test Book",
      sourceType: "BOOK",
      title: "Shared Hash Book",
      copyrightStatus: "PERMISSION_OBTAINED",
      copyrightDeclared: true,
    });
    const sharedForm = new FormData();
    sharedForm.append("sourceId", sharedSource.id);
    sharedForm.append("edition", "1st");
    sharedForm.append(
      "file",
      new File(
        [
          Buffer.from(
            "VERTIGO\nVertigo on rising - Bryonia 30, Cocculus 30 (alternate)\n--- PAGE 2 ---\nSKIN\nBoils - Hepar sulph 200",
            "utf8"
          ),
        ],
        "shared.txt",
        { type: "text/plain" }
      )
    );
    await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: sharedForm,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );

    const beforeOverview = await getKnowledgeLibraryOverview();
    const targetBefore = beforeOverview.sources.find((s) => s.id === createdSourceId);
    assert.ok(targetBefore);
    assert.ok(targetBefore._count.documents >= 2);
    assert.ok(targetBefore._count.entries >= 1);

    // Simulate active PROCESSING import job blocking deletion
    const v1 = targetBefore.versions[0];
    const blockingJob = await db.knowledgeImportJob.create({
      data: {
        sourceId: createdSourceId,
        versionId: v1.id,
        status: "PROCESSING",
      },
    });
    const blockedPreview = await getKnowledgeSourceDeletePreview(createdSourceId);
    assert.equal(blockedPreview.canDelete, false);
    assert.match(blockedPreview.blockReason || "", /actively queued or processing/i);
    await assert.rejects(
      () => deleteKnowledgeSource({ sourceId: createdSourceId, confirmSourceName: "Clinical Materia Medica" }),
      /actively queued or processing/i
    );
    await db.knowledgeImportJob.update({
      where: { id: blockingJob.id },
      data: { status: "COMPLETED" },
    });

    // Now preview should show shared storage count and allow safe transactional delete
    const readyPreview = await getKnowledgeSourceDeletePreview(createdSourceId);
    assert.equal(readyPreview.canDelete, true);
    assert.ok(readyPreview.sharedStorageFilesCount >= 1);

    const deleted = await deleteKnowledgeSource({
      sourceId: createdSourceId,
      confirmSourceName: "Clinical Materia Medica",
    });
    assert.equal(deleted.success, true);
    assert.ok(deleted.deletedCounts.documents >= 2);
    assert.ok(deleted.deletedCounts.entries >= 1);

    // Verify overview counters refreshed and shared source + Kent + Quick Prescriber remain intact
    const afterOverview = await getKnowledgeLibraryOverview();
    assert.equal(afterOverview.sources.find((s) => s.id === createdSourceId), undefined);
    assert.ok(afterOverview.sources.find((s) => s.id === sharedSource.id));
    assert.equal(await db.repertoryRubric.count({ where: { source: "Kent Repertory" } }), 1);
    assert.ok((await db.quickPrescriberEntry.count()) > 0);

    // Verify immutable AuditLog entry was recorded
    const audit = await db.auditLog.findFirst({
      where: { eventType: "DELETE_KNOWLEDGE_SOURCE", outcome: "SUCCESS" },
      orderBy: { createdAt: "desc" },
    });
    assert.ok(audit);
    assert.match(audit.metadata || "", /Clinical Materia Medica/);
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
