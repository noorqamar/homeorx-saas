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

    const discovered = await getDiscoveredComplaintCandidates({ sourceId: book1Id, filter: "ALL" });
    const melasma = discovered.candidates.find((c) => c.englishName === "Melasma Chloasma");
    assert.ok(melasma);
    assert.equal(melasma.workflowStatus, "NEEDS_REVIEW");
    assert.equal(melasma.needsUrduReview, true);
    assert.equal(melasma.pageNumber, 1);
    assert.ok(melasma.proposedUrduName && /[\u0600-\u06FF]/.test(melasma.proposedUrduName));

    // Cannot approve with invalid/placeholder/Roman Urdu translation
    await assert.rejects(
      () =>
        approveComplaintCandidateAction({
          candidateId: melasma.id,
          proposedUrduName: "chehre ki chhaiyan",
        }),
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

    const book2Discovered = await getDiscoveredComplaintCandidates({
      sourceId: book2Id,
      filter: "ALL",
    });
    const melasma2 = book2Discovered.candidates.find((c) => c.englishName === "Melasma Chloasma");
    assert.ok(melasma2);
    assert.equal(melasma2.matchStatus, "EXACT_EXISTING");
    assert.equal(melasma2.workflowStatus, "AUTO_MATCHED");

    // Repeated/subsequent approval of auto-matched candidate attaches second book origin without duplicating master ChiefComplaint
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

  await runTest("6. Smart Duplicate Grouping: spelling, Urdu aliases, word-order, & clinical distinction guard", async () => {
    const {
      compareCandidateWithMasterLibrary,
    } = await import("../src/lib/complaint-discovery");

    const sampleMasters = [
      {
        id: "m1",
        tenantId: null,
        name: "Back Pain",
        urduName: "کمر درد",
        category: "Joint and Back Pain",
        synonyms: "Backache, Lumbago",
        urduAliases: "پشت کا درد",
        transliteration: "kamar dard",
        normalizedSearchTerms: "back pain | backache | کمر درد",
        isActive: true,
      },
      {
        id: "m2",
        tenantId: null,
        name: "Headache",
        urduName: "سر درد",
        category: "Headache and Migraine",
        synonyms: "Cephalalgia",
        urduAliases: "دردِ سر, درد سر",
        transliteration: "sar dard",
        normalizedSearchTerms: "headache | سر درد",
        isActive: true,
      },
      {
        id: "m3",
        tenantId: null,
        name: "Diarrhea",
        urduName: "اسہال / دست",
        category: "Constipation and Diarrhea",
        synonyms: "Loose stools",
        urduAliases: "پیٹ خراب",
        transliteration: "ishaal",
        normalizedSearchTerms: "diarrhea | اسہال",
        isActive: true,
      },
      {
        id: "m4",
        tenantId: null,
        name: "High Blood Pressure",
        urduName: "بلند فشارِ خون",
        category: "Cardiovascular Complaints",
        synonyms: "Hypertension",
        urduAliases: "ہائی بلڈ پریشر",
        transliteration: "high blood pressure",
        normalizedSearchTerms: "high blood pressure | hypertension",
        isActive: true,
      },
      {
        id: "m5",
        tenantId: null,
        name: "Chest Pain",
        urduName: "سینے کا درد",
        category: "Cardiovascular Complaints",
        synonyms: null,
        urduAliases: null,
        transliteration: null,
        normalizedSearchTerms: "chest pain",
        isActive: true,
      },
      {
        id: "m6",
        tenantId: null,
        name: "Dry Cough",
        urduName: "خشک کھانسی",
        category: "Cough and Throat",
        synonyms: null,
        urduAliases: null,
        transliteration: null,
        normalizedSearchTerms: "dry cough",
        isActive: true,
      },
    ];

    // 1 & 2. Spelling variations
    const backAche = compareCandidateWithMasterLibrary("Back Ache", null, sampleMasters);
    assert.equal(backAche.autoMatchEligible, true);
    assert.equal(backAche.matchedComplaintId, "m1");

    const diarrhoea = compareCandidateWithMasterLibrary("Diarrhoea", null, sampleMasters);
    assert.equal(diarrhoea.autoMatchEligible, true);
    assert.equal(diarrhoea.matchedComplaintId, "m3");

    // 3. English & Urdu equivalent
    const urduHeadache = compareCandidateWithMasterLibrary("Pain in Skull", "سر درد", sampleMasters);
    assert.equal(urduHeadache.autoMatchEligible, true);
    assert.equal(urduHeadache.matchedComplaintId, "m2");

    // 4. Urdu alias match
    const urduAlias = compareCandidateWithMasterLibrary("Head Trouble", "درد سر", sampleMasters);
    assert.equal(urduAlias.autoMatchEligible, true);
    assert.equal(urduAlias.matchedComplaintId, "m2");

    // 5. Word-order variation
    const wordOrder = compareCandidateWithMasterLibrary("Pain in Back", null, sampleMasters);
    assert.equal(wordOrder.autoMatchEligible, true);
    assert.equal(wordOrder.matchedComplaintId, "m1");

    // 6. Clinically distinct conditions MUST NOT be grouped as duplicates
    const lowBp = compareCandidateWithMasterLibrary("Low Blood Pressure", null, sampleMasters);
    assert.equal(lowBp.autoMatchEligible, false);
    assert.equal(lowBp.matchStatus, "NEW_CANDIDATE");

    const chestAffections = compareCandidateWithMasterLibrary("Chest Affections", null, sampleMasters);
    assert.equal(chestAffections.autoMatchEligible, false);
    assert.equal(chestAffections.matchStatus, "NEW_CANDIDATE");

    const whoopingCough = compareCandidateWithMasterLibrary("Whooping Cough", null, sampleMasters);
    assert.equal(whoopingCough.autoMatchEligible, false);
    assert.equal(whoopingCough.matchStatus, "NEW_CANDIDATE");
  });

  await runTest("7. Expert Urdu translation, ambiguity queue, concurrent idempotent Approve & Add, & legacy Urdu backfill", async () => {
    __setTestSessionToken(adminToken);
    const { translateClinicalTermToUrdu } = await import("../src/lib/urdu-medical-translator");
    const { backfillMissingMasterUrduTranslations } = await import(
      "../src/lib/complaint-discovery"
    );

    // Stage 3 translation quality checks
    const adenoids = translateClinicalTermToUrdu({ englishName: "Adenoids" });
    assert.equal(adenoids.urduName, "غدودِ ناک و حلق کا بڑھ جانا");
    assert.equal(adenoids.needsUrduReview, false);

    const chest = translateClinicalTermToUrdu({ englishName: "Chest Affections" });
    assert.equal(chest.urduName, "سینے کے امراض");
    assert.equal(chest.needsUrduReview, false);

    const cramps = translateClinicalTermToUrdu({ englishName: "Cramps" });
    assert.equal(cramps.urduName, "تشنج یا پٹھوں میں کھنچاؤ");

    const dwarfish = translateClinicalTermToUrdu({ englishName: "Dwarfish" });
    assert.equal(dwarfish.urduName, "غیر معمولی طور پر پستہ قد");

    const warts = translateClinicalTermToUrdu({ englishName: "Warts" });
    assert.equal(warts.urduName, "مسّے");

    const heelPain = translateClinicalTermToUrdu({ englishName: "Heel Pain" });
    assert.equal(heelPain.urduName, "ایڑی کا درد");
    assert.equal(heelPain.translationSource, "CLINICAL_COMPOSER");

    // Ambiguous term goes to review queue
    const ambiguous = translateClinicalTermToUrdu({ englishName: "Affections" });
    assert.equal(ambiguous.needsUrduReview, true);
    assert.equal(ambiguous.translationSource, "AMBIGUOUS");

    // Upload a book with Adenoids + Heel Pain + Affections
    const smartBook = await createKnowledgeSource({
      name: "Clarke Prescriber",
      sourceType: "REPERTORY",
      title: "Clarke Clinical Repertory",
    });

    const fd = new FormData();
    fd.append("sourceId", smartBook.id);
    fd.append(
      "file",
      new File(
        [
          Buffer.from(
            "RESPIRATORY\nAdenoids - Agraphis 30\nEXTREMITIES\nHeel Pain - Phytolacca 30\nGENERAL\nAffections - Sulphur 30\n",
            "utf8"
          ),
        ],
        "clarke.txt",
        { type: "text/plain" }
      )
    );
    await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );

    const newQueue = await getDiscoveredComplaintCandidates({
      sourceId: smartBook.id,
      filter: "NEW",
    });
    const adenoidsCand = newQueue.candidates.find((c) => c.englishName === "Adenoids");
    assert.ok(adenoidsCand);
    assert.equal(adenoidsCand.workflowStatus, "NEW");
    assert.equal(adenoidsCand.proposedUrduName, "غدودِ ناک و حلق کا بڑھ جانا");

    const reviewQueue = await getDiscoveredComplaintCandidates({
      sourceId: smartBook.id,
      filter: "NEEDS_REVIEW",
    });
    assert.ok(reviewQueue.candidates.some((c) => c.englishName === "Affections"));

    // Concurrent Approve & Add requests must be idempotent without duplicate master records
    const [r1, r2] = await Promise.all([
      approveComplaintCandidateAction({ candidateId: adenoidsCand.id }),
      approveComplaintCandidateAction({ candidateId: adenoidsCand.id }),
    ]);
    assert.equal(r1.success, true);
    assert.equal(r2.success, true);

    const adenoidsMasters = await db.chiefComplaint.findMany({
      where: { tenantId: null, name: "Adenoids" },
    });
    assert.equal(adenoidsMasters.length, 1);

    // Existing approved record missing Urdu translation -> safely enriched by backfill
    const legacy = await db.chiefComplaint.create({
      data: {
        tenantId: null,
        name: "Dwarfish",
        urduName: null,
        category: "General Symptoms",
        scopeKey: "global:dwarfish-legacy-test",
        isActive: true,
      },
    });
    const backfill = await backfillMissingMasterUrduTranslations();
    assert.ok(backfill.updated >= 1);
    const updatedLegacy = await db.chiefComplaint.findUnique({ where: { id: legacy.id } });
    assert.equal(updatedLegacy?.urduName, "غیر معمولی طور پر پستہ قد");
  });

  await runTest("8. Mandatory Urdu Completeness: all Quick Prescriber symptoms, screenshot examples, AI provider retry, & validation gate", async () => {
    const {
      __setTranslationAIProvidersForTest,
      translateClinicalTermToUrdu,
      translateClinicalTermToUrduAsync,
      validateUrduTranslation,
    } = await import("../src/lib/urdu-medical-translator");
    const qpRows = await db.quickPrescriberEntry.findMany({ where: { active: true } });
    assert.equal(qpRows.length, 123);

    // Screenshot examples
    const masturbation = translateClinicalTermToUrdu({ englishName: "Masturbation habit" });
    assert.equal(masturbation.urduName, "خود لذتی کی عادت");
    assert.equal(masturbation.needsUrduReview, false);

    const mosquito = translateClinicalTermToUrdu({ englishName: "Mosquito bites" });
    assert.equal(mosquito.urduName, "مچھروں کا کاٹنا");
    assert.equal(mosquito.needsUrduReview, false);

    const teasing = translateClinicalTermToUrdu({ englishName: "Teasing cough" });
    assert.equal(teasing.urduName, "گدگدی یا خراش پیدا کرنے والی کھانسی");
    assert.equal(teasing.needsUrduReview, false);

    const tonsilitis = translateClinicalTermToUrdu({ englishName: "Tonsilitis" });
    assert.equal(tonsilitis.urduName, "ورمِ لوزتین (ٹانسلز کی سوزش)");
    assert.equal(tonsilitis.needsUrduReview, false);

    // Validation rejects Roman Urdu, English copy, and placeholders
    assert.equal(validateUrduTranslation("sar dard", "Headache").valid, false);
    assert.equal(validateUrduTranslation("Headache", "Headache").valid, false);
    assert.equal(validateUrduTranslation("N/A", "Headache").valid, false);
    assert.equal(validateUrduTranslation("سر درد", "Headache").valid, true);

    // Every single Quick Prescriber symptom must receive a non-empty, valid Urdu script translation
    for (const item of qpRows) {
      const cls = classifyComplaintCandidate(item.symptom);
      if (!cls.eligible) continue;
      const tr = translateClinicalTermToUrdu({
        englishName: cls.cleanedEnglishName,
        rawCategory: item.category,
        contextText: item.originalSourceText,
      });
      assert.ok(
        validateUrduTranslation(tr.urduName, cls.cleanedEnglishName).valid,
        `Missing valid Urdu for Quick Prescriber symptom: ${item.symptom} -> ${tr.urduName}`
      );
    }

    // Provider failure + alternative model retry + concurrent requests
    let primaryCalls = 0;
    let altCalls = 0;
    __setTranslationAIProvidersForTest([
      {
        name: "primary-broken",
        translate: async () => {
          primaryCalls++;
          throw new Error("Simulated primary provider timeout");
        },
      },
      {
        name: "alt-healthy",
        translate: async ({ englishName }) => {
          altCalls++;
          return {
            urduName: `متبادل طبی ترجمہ (${englishName === "Xanthelasma" ? "پلکوں پر زرد دھبے" : "طبی کیفیت"})`,
            confidence: 0.9,
          };
        },
      },
    ]);

    try {
      const [c1, c2] = await Promise.all([
        translateClinicalTermToUrduAsync({ englishName: "Xanthelasma" }),
        translateClinicalTermToUrduAsync({ englishName: "Pterygium" }),
      ]);
      assert.ok(primaryCalls >= 2);
      assert.ok(altCalls >= 2);
      assert.equal(c1.translationSource, "AI_GENERATED");
      assert.equal(c2.translationSource, "AI_GENERATED");
      assert.ok(validateUrduTranslation(c1.urduName, "Xanthelasma").valid);
    } finally {
      __setTranslationAIProvidersForTest(null);
    }
  });

  await runTest("9. Resumable Urdu Translation Repair: fixes untranslated backlog, preserves manual edits, & supports cursor resumption", async () => {
    __setTestSessionToken(adminToken);
    const { runUrduTranslationRepairAction } = await import(
      "../src/app/actions/complaint-discovery"
    );

    const repairBook = await createKnowledgeSource({
      name: "Repair Test Book",
      sourceType: "BOOK",
      title: "Repair Test Book",
    });

    // Seed 3 untranslated/invalid candidates + 1 manually edited candidate
    const manualCand = await db.chiefComplaintCandidate.create({
      data: {
        candidateKey: `repair:manual:${Date.now()}`,
        sourceId: repairBook.id,
        originalText: "Masturbation habit",
        englishName: "Masturbation Habit",
        proposedUrduName: "دستی طور پر منظور شدہ ترجمہ",
        suggestedCategory: "Mental and Emotional Symptoms",
        normalizedTerms: "masturbation habit",
        matchStatus: "NEW_CANDIDATE",
        translationStatus: "EDITED",
        isManuallyEdited: true,
        isManuallyVerified: true,
        needsUrduReview: false,
        workflowStatus: "NEW",
        reviewStatus: "PENDING",
      },
    });

    const broken1 = await db.chiefComplaintCandidate.create({
      data: {
        candidateKey: `repair:b1:${Date.now()}`,
        sourceId: repairBook.id,
        originalText: "Teasing cough - Bell 30",
        englishName: "Teasing Cough",
        proposedUrduName: null,
        suggestedCategory: "Cough and Throat",
        normalizedTerms: "teasing cough",
        matchStatus: "NEW_CANDIDATE",
        translationStatus: "NEEDS_REVIEW",
        needsUrduReview: true,
        workflowStatus: "NEEDS_REVIEW",
        reviewStatus: "PENDING",
      },
    });

    const broken2 = await db.chiefComplaintCandidate.create({
      data: {
        candidateKey: `repair:b2:${Date.now()}`,
        sourceId: repairBook.id,
        originalText: "Tonsilitis",
        englishName: "Tonsilitis",
        proposedUrduName: "N/A",
        suggestedCategory: "Cough and Throat",
        normalizedTerms: "tonsilitis",
        matchStatus: "NEW_CANDIDATE",
        translationStatus: "NEEDS_REVIEW",
        needsUrduReview: true,
        workflowStatus: "NEEDS_REVIEW",
        reviewStatus: "PENDING",
      },
    });

    // Run resumable repair in small batches (cursor pagination)
    let cursor: string | null = null;
    let batches = 0;
    do {
      const res = await runUrduTranslationRepairAction({ batchSize: 10, cursor });
      batches++;
      cursor = res.nextCursor;
      if (res.done || !cursor) break;
    } while (batches < 30);

    assert.ok(batches >= 1);

    const manualAfter = await db.chiefComplaintCandidate.findUnique({
      where: { id: manualCand.id },
    });
    assert.equal(manualAfter?.proposedUrduName, "دستی طور پر منظور شدہ ترجمہ");

    const b1After = await db.chiefComplaintCandidate.findUnique({
      where: { id: broken1.id },
    });
    assert.equal(b1After?.proposedUrduName, "گدگدی یا خراش پیدا کرنے والی کھانسی");
    assert.equal(b1After?.workflowStatus, "NEW");
    assert.equal(b1After?.needsUrduReview, false);

    const b2After = await db.chiefComplaintCandidate.findUnique({
      where: { id: broken2.id },
    });
    assert.equal(b2After?.proposedUrduName, "ورمِ لوزتین (ٹانسلز کی سوزش)");
    assert.equal(b2After?.workflowStatus, "NEW");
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
