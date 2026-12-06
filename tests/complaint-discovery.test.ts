import assert from "node:assert/strict";
import { NextRequest } from "next/server";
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
  const { ensureChiefComplaintsSeeded } = await import("../src/lib/chief-complaints-seed");
  const {
    classifyComplaintCandidate,
    compareCandidateWithMasterLibrary,
  } = await import("../src/lib/complaint-discovery");
  const { filterChiefComplaints } = await import("../src/lib/complaint-search");
  const {
    getChiefComplaintOptions,
    searchChiefComplaints,
  } = await import("../src/app/actions/chief-complaints");
  const { createKnowledgeSource } = await import("../src/app/actions/knowledge-library");
  const {
    approveComplaintCandidateAction,
    bulkApproveComplaintCandidatesAction,
    getDiscoveredComplaintCandidates,
    mergeComplaintCandidateAction,
    rejectComplaintCandidateAction,
    runQuickPrescriberDiscoveryAction,
    updateComplaintCandidateAction,
  } = await import("../src/app/actions/complaint-discovery");
  const { POST: uploadDocumentPost } = await import(
    "../src/app/api/admin/knowledge-library/upload/route"
  );

  // Seed Super Admin, Doctor, Patient, Prescription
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
      firebaseUid: "uid-admin-cd",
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
    data: {
      id: "tenant-cd-doc",
      name: "Doctor Clinic",
      clinicName: "Doctor Clinic",
      accountStatus: "active",
    },
  });
  const doctor = await db.doctor.create({
    data: {
      tenantId: docTenant.id,
      email: "doc-cd@clinic.test",
      firebaseUid: "uid-doc-cd",
      name: "Dr. Clinic",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const patient = await db.patient.create({
    data: {
      tenantId: docTenant.id,
      patientNumber: "PAT-CD-001",
      name: "Amina Bibi",
      age: 34,
      gender: "Female",
      phone: "03001234567",
    },
  });
  const existingRx = await db.prescription.create({
    data: {
      tenantId: docTenant.id,
      doctorId: doctor.id,
      patientId: patient.id,
      prescriptionNumber: "RX-CD-001",
      chiefComplaint: "Headache\nVomiting",
    },
  });

  await ensureChiefComplaintsSeeded(db);
  const initialMasterCount = await db.chiefComplaint.count({ where: { tenantId: null } });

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
      exp: Date.now() + 60 * 60 * 1000,
    });

  const adminToken = makeToken(superAdmin, "SUPER_ADMIN");
  const doctorToken = makeToken(doctor, "DOCTOR");

  await runTest("1. Classification & Duplicate Engine: Patient complaints vs modalities/instructions, English/Urdu/Alias/Similar detection", async () => {
    assert.equal(classifyComplaintCandidate("Sciatica").eligible, true);
    assert.equal(classifyComplaintCandidate("Worse after eating").eligible, false);
    assert.equal(classifyComplaintCandidate("Give Belladonna 30C TDS").eligible, false);

    const master = await db.chiefComplaint.findMany({ where: { tenantId: null } });
    const exactEng = compareCandidateWithMasterLibrary("Headache", "سر درد", master);
    assert.equal(exactEng.matchStatus, "EXACT_EXISTING");

    const exactUr = compareCandidateWithMasterLibrary("Severe Cephalic Ache", "سر درد", master);
    assert.equal(exactUr.matchStatus, "EXACT_EXISTING");

    const aliasMatch = compareCandidateWithMasterLibrary("Cephalalgia", null, master);
    assert.equal(aliasMatch.matchStatus, "ALIAS_EXISTING");

    const similarMatch = compareCandidateWithMasterLibrary("Pain in Back", null, master);
    assert.ok(
      similarMatch.matchStatus === "SIMILAR_EXISTING" ||
        similarMatch.matchStatus === "ALIAS_EXISTING" ||
        similarMatch.matchStatus === "EXACT_EXISTING"
    );
  });

  await runTest("2. Quick Prescriber Initial Backfill: analyzes all 123 symptoms without auto-publishing", async () => {
    __setTestSessionToken(adminToken);
    const report = await runQuickPrescriberDiscoveryAction();
    assert.equal(report.totalAnalyzed, 123);
    assert.ok(report.eligibleComplaints > 0);
    assert.ok(report.exactMatches + report.aliasMatches > 0);

    // Master library count must NOT increase automatically
    assert.equal(
      await db.chiefComplaint.count({ where: { tenantId: null } }),
      initialMasterCount
    );

    // Re-running is idempotent
    const secondReport = await runQuickPrescriberDiscoveryAction();
    assert.equal(secondReport.createdCandidates, 0);
  });

  let book1Id = "";
  let book2Id = "";

  await runTest("3. Book upload triggers discovery, handles missing Urdu, edits, approves with traceability, and rejects non-complaints", async () => {
    __setTestSessionToken(adminToken);

    const book1 = await createKnowledgeSource({
      name: "Clinical Repertory Vol 1",
      sourceType: "BOOK",
      title: "Clinical Repertory Vol 1",
      copyrightStatus: "PERMISSION_OBTAINED",
      copyrightDeclared: true,
    });
    book1Id = book1.id;

    const doc1Text = [
      "URINARY\nRenal Calculi - Berberis Vulgaris 30\nSKIN\nMelasma Chloasma - Sepia 200\nMODALITIES\nWorse in cold damp weather - Rhus Tox 30",
    ].join("\n");
    const fd1 = new FormData();
    fd1.append("sourceId", book1Id);
    fd1.append("edition", "1st");
    fd1.append("file", new File([Buffer.from(doc1Text, "utf8")], "book1.txt", { type: "text/plain" }));

    const res1 = await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd1,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    assert.equal(res1.status, 200);

    const discovered = await getDiscoveredComplaintCandidates({ sourceId: book1Id });
    const melasma = discovered.candidates.find((c) => c.englishName === "Melasma Chloasma");
    assert.ok(melasma);
    assert.equal(melasma.needsUrduReview, true);
    assert.equal(melasma.pageNumber, 1);

    // Cannot approve without Urdu translation
    await assert.rejects(
      () => approveComplaintCandidateAction({ candidateId: melasma.id }),
      /Urdu Name is required/i
    );

    // Bulk approve must skip Needs Urdu Review
    const bulkRes = await bulkApproveComplaintCandidatesAction([melasma.id]);
    assert.equal(bulkRes.approvedCount, 0);

    // Super Admin adds accurate Urdu translation and approves
    await updateComplaintCandidateAction({
      candidateId: melasma.id,
      englishName: "Melasma Chloasma",
      proposedUrduName: "چہرے کی چھائیاں",
      englishAliases: "Chloasma, Facial Pigmentation",
      urduAliases: "چھائیاں",
      transliteration: "chhaiyan",
      suggestedCategory: "Skin Complaints",
    });

    const approved = await approveComplaintCandidateAction({ candidateId: melasma.id });
    assert.equal(approved.success, true);
    assert.equal(approved.createdNew, true);

    // Verify origin traceability
    const origins = await db.chiefComplaintOrigin.findMany({
      where: { chiefComplaintId: approved.complaint.id },
    });
    assert.equal(origins.length, 1);
    assert.equal(origins[0].sourceId, book1Id);
    assert.equal(origins[0].pageNumber, 1);
  });

  await runTest("4. Multiple books with same complaint retain origins without duplicating master; Merge & Reject work", async () => {
    __setTestSessionToken(adminToken);

    const book2 = await createKnowledgeSource({
      name: "Clinical Repertory Vol 2",
      sourceType: "BOOK",
      title: "Clinical Repertory Vol 2",
      copyrightStatus: "PERMISSION_OBTAINED",
      copyrightDeclared: true,
    });
    book2Id = book2.id;

    const doc2Text =
      "SKIN\nMelasma Chloasma - Lycopodium 200\nGENERAL\nWriter Cramp - Gelsemium 30\nPAIN\nCephalalgia Frontalis - Belladonna 30";
    const fd2 = new FormData();
    fd2.append("sourceId", book2Id);
    fd2.append("edition", "1st");
    fd2.append("file", new File([Buffer.from(doc2Text, "utf8")], "book2.txt", { type: "text/plain" }));
    await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd2,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );

    const book2Discovered = await getDiscoveredComplaintCandidates({ sourceId: book2Id });
    const melasma2 = book2Discovered.candidates.find((c) => c.englishName === "Melasma Chloasma");
    assert.ok(melasma2);
    assert.equal(melasma2.matchStatus, "EXACT_EXISTING");

    // Approving exact match attaches second book origin without duplicating master ChiefComplaint
    const approve2 = await approveComplaintCandidateAction({
      candidateId: melasma2.id,
      proposedUrduName: "چہرے کی چھائیاں",
    });
    assert.equal(approve2.createdNew, false);

    const origins = await db.chiefComplaintOrigin.findMany({
      where: { chiefComplaintId: approve2.complaint.id },
    });
    assert.equal(origins.length, 2);

    // Merge Cephalalgia Frontalis into Headache
    const ceph = book2Discovered.candidates.find((c) => c.englishName === "Cephalalgia Frontalis");
    const headache = await db.chiefComplaint.findFirst({
      where: { tenantId: null, name: "Headache" },
    });
    assert.ok(ceph && headache);
    await mergeComplaintCandidateAction({
      candidateId: ceph.id,
      targetComplaintId: headache.id,
      addAsAlias: true,
    });

    // Reject Writer Cramp
    const cramp = book2Discovered.candidates.find((c) => c.englishName === "Writer Cramp");
    assert.ok(cramp);
    await rejectComplaintCandidateAction({
      candidateId: cramp.id,
      reviewNotes: "Test rejection",
    });
    const rejectedRow = await db.chiefComplaintCandidate.findUnique({ where: { id: cramp.id } });
    assert.equal(rejectedRow?.reviewStatus, "REJECTED");

    // Uploading v2 of book2 must preserve already-reviewed candidates
    const fd2v2 = new FormData();
    fd2v2.append("sourceId", book2Id);
    fd2v2.append("edition", "2nd");
    fd2v2.append(
      "file",
      new File([Buffer.from(doc2Text + "\nSKIN\nChilblains - Agaricus 30", "utf8")], "book2-v2.txt", {
        type: "text/plain",
      })
    );
    await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd2v2,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    const crampAfterV2 = await db.chiefComplaintCandidate.findUnique({ where: { id: cramp.id } });
    assert.equal(crampAfterV2?.reviewStatus, "REJECTED");
  });

  await runTest("5. New Prescription bilingual search (English, Urdu, Alias) + Unauthorized Doctor block + Existing data preservation", async () => {
    // Ordinary doctor cannot run discovery or approve/reject/merge
    __setTestSessionToken(doctorToken);
    await assert.rejects(() => runQuickPrescriberDiscoveryAction(), /FORBIDDEN/i);
    await assert.rejects(() => getDiscoveredComplaintCandidates(), /FORBIDDEN/i);

    // Doctor CAN search & select approved complaint in New Prescription in English, Urdu, and Alias!
    const allOptions = await getChiefComplaintOptions();
    const engMatches = filterChiefComplaints(allOptions, "Melasma");
    assert.ok(engMatches.some((c) => c.name === "Melasma Chloasma"));

    const urduMatches = filterChiefComplaints(allOptions, "چہرے");
    assert.ok(urduMatches.some((c) => c.name === "Melasma Chloasma"));

    const serverUrdu = await searchChiefComplaints("چھائیاں");
    assert.ok(serverUrdu.some((c) => c.name === "Melasma Chloasma"));

    const aliasSearch = await searchChiefComplaints("Cephalalgia Frontalis");
    assert.ok(aliasSearch.some((c) => c.name === "Headache"));

    // Existing prescriptions and initial complaints remain intact
    const rxCheck = await db.prescription.findUnique({ where: { id: existingRx.id } });
    assert.equal(rxCheck?.chiefComplaint, "Headache\nVomiting");
  });

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Chief Complaint Discovery tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
