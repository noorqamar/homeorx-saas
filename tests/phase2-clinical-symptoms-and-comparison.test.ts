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
    approveSymptomCandidateAction,
    getClinicalSymptomOptions,
    getDiscoveredClinicalSymptoms,
    getRelatedClinicalSymptomsForComplaints,
    rejectSymptomCandidateAction,
    runQuickPrescriberSymptomDiscoveryAction,
    searchClinicalSymptoms,
  } = await import("../src/app/actions/clinical-symptoms");
  const {
    confirmComparisonRemedySelectionAction,
    runComparativeRemedyAnalysisAction,
  } = await import("../src/app/actions/comparative-remedy-analysis");
  const {
    compareSymptomCandidateWithMaster,
    parseClinicalSymptomAttributes,
  } = await import("../src/lib/clinical-symptom-discovery");
  const { rankComparativeRemedyEvidence } = await import(
    "../src/lib/comparative-remedy-analysis"
  );
  const { createKnowledgeSource } = await import(
    "../src/app/actions/knowledge-library"
  );
  const { POST: uploadDocumentPost } = await import(
    "../src/app/api/admin/knowledge-library/upload/route"
  );
  const {
    createInlinePatientForPrescription,
    findDuplicatePatientByPhone,
    searchPatients,
  } = await import("../src/app/actions/patients");
  const { createPrescription } = await import(
    "../src/app/actions/prescriptions"
  );

  // Seed Super Admin, Doctor A, Doctor B, Patient A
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
      firebaseUid: "uid-p2-admin",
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
    data: {
      id: "tenant-p2-a",
      name: "Clinic A",
      clinicName: "Clinic A",
      accountStatus: "active",
    },
  });
  const docA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doca@clinic.test",
      firebaseUid: "uid-p2-doca",
      name: "Dr. A",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const tenantB = await db.tenant.create({
    data: {
      id: "tenant-p2-b",
      name: "Clinic B",
      clinicName: "Clinic B",
      accountStatus: "active",
    },
  });
  const docB = await db.doctor.create({
    data: {
      tenantId: tenantB.id,
      email: "docb@clinic.test",
      firebaseUid: "uid-p2-docb",
      name: "Dr. B",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const patientA = await db.patient.create({
    data: {
      tenantId: tenantA.id,
      ownerDoctorId: docA.id,
      patientNumber: "PAT-P2-1",
      name: "Ayesha",
      gender: "FEMALE",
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
      exp: Date.now() + 60 * 60 * 1000,
    });

  const adminToken = makeToken(superAdmin, "SUPER_ADMIN");
  const docAToken = makeToken(docA, "DOCTOR");
  const docBToken = makeToken(docB, "DOCTOR");

  await ensureChiefComplaintsSeeded(db);

  await runTest("1. Phase 1 preservation & Clinical Symptoms separation + modality distinction", async () => {
    const masterHeadache = await db.chiefComplaint.findFirst({
      where: { tenantId: null, name: "Headache" },
    });
    const masterVertigo = await db.chiefComplaint.findFirst({
      where: { tenantId: null, name: "Vertigo" },
    });
    assert.ok(masterHeadache && masterVertigo);

    const sunAttrs = parseClinicalSymptomAttributes("Headache worse from sunlight");
    assert.equal(sunAttrs.aggravatingFactors, "sunlight");

    const pressAttrs = parseClinicalSymptomAttributes("Headache better by pressure");
    assert.equal(pressAttrs.amelioratingFactors, "pressure");

    // Distinct modalities must NEVER be merged as duplicates
    const existingMasters = [
      {
        id: "s-sun",
        tenantId: null,
        englishName: "Headache worse from sunlight",
        urduName: "سر درد (دھوپ سے شدت)",
        category: "Headache and Migraine",
        aggravatingFactors: "sunlight",
        amelioratingFactors: null,
        timeConditions: null,
        laterality: null,
        isActive: true,
      },
    ];
    const cmp = compareSymptomCandidateWithMaster(
      "Headache better by pressure",
      "سر درد (دباؤ سے افاقہ)",
      pressAttrs,
      existingMasters
    );
    assert.equal(cmp.matchStatus, "NEW_SYMPTOM");
  });

  await runTest("2. Quick Prescriber Initial Symptom Backfill + Book Discovery + Super Admin Approval & Traceability", async () => {
    __setTestSessionToken(adminToken);

    const qpReport = await runQuickPrescriberSymptomDiscoveryAction();
    assert.equal(qpReport.totalEntriesAnalyzed, 123);
    assert.ok(qpReport.newClinicalSymptomCandidates > 0);
    assert.ok(qpReport.nonSymptomOrInstructionCount > 0);

    // Upload Book 1 (Published) & Book 2 (Draft/Unpublished)
    const book1 = await createKnowledgeSource({
      name: "Boericke Materia Medica",
      sourceType: "MATERIA_MEDICA",
      title: "Boericke Pocket Manual",
      edition: "9th Edition",
    });
    await db.knowledgeSource.update({
      where: { id: book1.id },
      data: {
        status: "PUBLISHED",
        copyrightDeclared: true,
        copyrightStatus: "PUBLIC_DOMAIN",
      },
    });

    const fd1 = new FormData();
    fd1.append("sourceId", book1.id);
    fd1.append("edition", "9th Edition");
    fd1.append(
      "file",
      new File(
        [
          Buffer.from(
            "HEADACHE\nHeadache worse from sunlight - Glonoinum 30C, Natrum Muriaticum 200C\nHeadache better by pressure - Bryonia Alba 30C\n",
            "utf8"
          ),
        ],
        "boericke.txt",
        { type: "text/plain" }
      )
    );
    const up1 = await uploadDocumentPost(
      new NextRequest("http://localhost:3000/api/admin/knowledge-library/upload", {
        method: "POST",
        body: fd1,
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    assert.equal(up1.status, 200);

    const disc = await getDiscoveredClinicalSymptoms({ sourceId: book1.id, filter: "NEW" });
    const sunCand = disc.candidates.find((c) =>
      c.englishName.toLowerCase().includes("sunlight")
    );
    const pressCand = disc.candidates.find((c) =>
      c.englishName.toLowerCase().includes("pressure")
    );
    assert.ok(sunCand && pressCand);
    assert.ok(sunCand.proposedUrduName && /[\u0600-\u06FF]/.test(sunCand.proposedUrduName));

    // Approve both symptoms
    const app1 = await approveSymptomCandidateAction({ candidateId: sunCand.id });
    const app2 = await approveSymptomCandidateAction({ candidateId: pressCand.id });
    assert.equal(app1.success, true);
    assert.equal(app2.success, true);

    // Verify source page traceability
    const refs = await db.symptomSourceReference.findMany({
      where: { clinicalSymptomId: app1.symptom.id },
    });
    assert.equal(refs.length, 1);
    assert.equal(refs[0].sourceName, "Boericke Materia Medica");
    assert.equal(refs[0].pageNumber, 1);

    // Verify independent symptom & multi-complaint association
    const independent = await db.clinicalSymptom.create({
      data: {
        tenantId: null,
        englishName: "Vertigo on rising from bed",
        urduName: "بستر سے اٹھنے پر چکر آنا",
        category: "Neurological Complaints",
        scopeKey: "global:vertigo-on-rising-from-bed-test",
        isActive: true,
      },
    });
    const headache = await db.chiefComplaint.findFirst({
      where: { tenantId: null, name: "Headache" },
    });
    const vertigo = await db.chiefComplaint.findFirst({
      where: { tenantId: null, name: "Vertigo" },
    });
    assert.ok(headache && vertigo);
    await db.chiefComplaintSymptom.createMany({
      data: [
        { chiefComplaintId: headache.id, clinicalSymptomId: independent.id },
        { chiefComplaintId: vertigo.id, clinicalSymptomId: independent.id },
      ],
    });
    const links = await db.chiefComplaintSymptom.findMany({
      where: { clinicalSymptomId: independent.id },
    });
    assert.equal(links.length, 2);
  });

  await runTest("3. Bilingual Clinical Symptom Search (English, Urdu, Aliases, & Related Suggestions)", async () => {
    __setTestSessionToken(docAToken);

    const all = await getClinicalSymptomOptions();
    assert.ok(all.some((s) => s.englishName.includes("sunlight")));

    const engSearch = await searchClinicalSymptoms("sunlight");
    assert.ok(engSearch.some((s) => s.englishName.includes("sunlight")));

    const urSearch = await searchClinicalSymptoms("دھوپ");
    assert.ok(urSearch.some((s) => s.englishName.includes("sunlight")));

    const related = await getRelatedClinicalSymptomsForComplaints(["Headache"]);
    assert.ok(related.some((s) => s.englishName.includes("sunlight")));
  });

  await runTest("4. Multi-Book Comparative Remedy Analysis: aggregation, unpublished exclusion, explainable ranking, & doctor-controlled selection", async () => {
    __setTestSessionToken(adminToken);

    // Create a second published book mentioning Natrum Muriaticum & Belladonna
    const book2 = await createKnowledgeSource({
      name: "Clarke Clinical Repertory",
      sourceType: "REPERTORY",
      title: "Clarke Repertory",
      edition: "3rd Edition",
    });
    await db.knowledgeSource.update({
      where: { id: book2.id },
      data: {
        status: "PUBLISHED",
        copyrightDeclared: true,
        copyrightStatus: "PUBLIC_DOMAIN",
      },
    });

    const sunSym = await db.clinicalSymptom.findFirst({
      where: { englishName: { contains: "sunlight" } },
    });
    const pressSym = await db.clinicalSymptom.findFirst({
      where: { englishName: { contains: "pressure" } },
    });
    assert.ok(sunSym && pressSym);

    // Add direct evidence in Book 2 for Natrum Muriaticum on BOTH symptoms, plus an unpublished source that MUST be excluded
    const draftBook = await createKnowledgeSource({
      name: "Unpublished Draft Book",
      sourceType: "BOOK",
      title: "Draft Book",
    });
    await db.remedySymptomEvidence.createMany({
      data: [
        {
          evidenceKey: "ev-clarke-natmur-sun",
          clinicalSymptomId: sunSym.id,
          remedyName: "Natrum Muriaticum",
          potency: "200C",
          sourceId: book2.id,
          sourceName: book2.name,
          edition: "3rd Edition",
          pageNumber: 42,
          originalExcerpt: "Headache worse from sunlight — Natrum Mur 200C",
          evidenceStrength: "MODALITY_MATCH",
          isPublished: true,
        },
        {
          evidenceKey: "ev-clarke-natmur-press",
          clinicalSymptomId: pressSym.id,
          remedyName: "Natrum Muriaticum",
          potency: "200C",
          sourceId: book2.id,
          sourceName: book2.name,
          edition: "3rd Edition",
          pageNumber: 43,
          originalExcerpt: "Headache better by pressure — Natrum Mur 200C",
          evidenceStrength: "DIRECT",
          isPublished: true,
        },
        {
          evidenceKey: "ev-draft-secret-remedy",
          clinicalSymptomId: sunSym.id,
          remedyName: "UnpublishedSecretRemedy",
          potency: "1M",
          sourceId: draftBook.id,
          sourceName: draftBook.name,
          pageNumber: 1,
          originalExcerpt: "Unpublished test",
          evidenceStrength: "DIRECT",
          isPublished: false,
        },
      ],
    });

    // Doctor A runs Comparative Remedy Analysis
    __setTestSessionToken(docAToken);
    const run1 = await runComparativeRemedyAnalysisAction({
      patientId: patientA.id,
      chiefComplaints: ["Headache"],
      selectedSymptoms: [
        { id: sunSym.id, englishName: sunSym.englishName },
        { id: pressSym.id, englishName: pressSym.englishName },
      ],
    });
    const run2 = await runComparativeRemedyAnalysisAction({
      patientId: patientA.id,
      chiefComplaints: ["Headache"],
      selectedSymptoms: [
        { id: sunSym.id, englishName: sunSym.englishName },
        { id: pressSym.id, englishName: pressSym.englishName },
      ],
    });

    assert.equal(run1.analysis.insufficientEvidence, false);
    // Deterministic ranking reproducibility
    assert.deepEqual(
      run1.analysis.rankedRemedies.map((r) => [r.remedyName, r.correspondenceScore]),
      run2.analysis.rankedRemedies.map((r) => [r.remedyName, r.correspondenceScore])
    );

    // Unpublished book remedy must NEVER appear
    assert.equal(
      run1.analysis.rankedRemedies.some(
        (r) => r.remedyName === "UnpublishedSecretRemedy"
      ),
      false
    );

    // Natrum Muriaticum ranks #1 because it matches BOTH symptoms across published books
    assert.equal(run1.analysis.rankedRemedies[0].remedyName, "Natrum Muriaticum");
    assert.equal(run1.analysis.rankedRemedies[0].matchedSymptoms.length, 2);

    // Confirm no auto-prescribing: selectedByDoctor starts false, turns true only after explicit doctor confirmation
    const beforeConfirm = await db.remedyComparisonResult.findFirst({
      where: { sessionId: run1.sessionId, remedyName: "Natrum Muriaticum" },
    });
    assert.equal(beforeConfirm?.selectedByDoctor, false);

    await confirmComparisonRemedySelectionAction({
      sessionId: run1.sessionId,
      remedyName: "Natrum Muriaticum",
    });
    const afterConfirm = await db.remedyComparisonResult.findFirst({
      where: { sessionId: run1.sessionId, remedyName: "Natrum Muriaticum" },
    });
    assert.equal(afterConfirm?.selectedByDoctor, true);

    // Insufficient evidence handling
    const emptyAnalysis = rankComparativeRemedyEvidence(
      [{ englishName: "Rare Unmatched Symptom" }],
      []
    );
    assert.equal(emptyAnalysis.insufficientEvidence, true);
    assert.equal(
      emptyAnalysis.insufficientReason,
      "Insufficient source evidence for a reliable ranking."
    );
  });

  await runTest("5. Security & Tenant Isolation: Regular Doctor blocked from master edits & cross-tenant comparison sessions", async () => {
    __setTestSessionToken(docAToken);
    await assert.rejects(
      () => runQuickPrescriberSymptomDiscoveryAction(),
      /FORBIDDEN/i
    );
    await assert.rejects(
      () => rejectSymptomCandidateAction({ candidateId: "non-existent" }),
      /FORBIDDEN/i
    );

    // Doctor B cannot run comparative analysis on Doctor A's patient
    __setTestSessionToken(docBToken);
    await assert.rejects(
      () =>
        runComparativeRemedyAnalysisAction({
          patientId: patientA.id,
          chiefComplaints: ["Headache"],
          selectedSymptoms: [{ englishName: "Headache worse from sunlight" }],
        }),
      /FORBIDDEN/i
    );
  });

  await runTest("6. Live Clinical Symptom Autocomplete: single-char (V, C), partial (Vom, Head, Pain), Urdu, aliases, category filter, & no-results", async () => {
    const { filterClinicalSymptoms } = await import(
      "../src/lib/clinical-symptom-search"
    );
    const { filterChiefComplaints } = await import("../src/lib/complaint-search");
    const { getChiefComplaintOptions } = await import(
      "../src/app/actions/chief-complaints"
    );

    const sampleSymptoms = [
      {
        id: "sym-vomit",
        englishName: "Vomiting with colic",
        urduName: "پیٹ کے مروڑ کے ساتھ قے",
        category: "Nausea and Vomiting",
        englishAliases: "Emesis with colic",
        urduAliases: "الٹیاں",
        transliteration: "qai",
      },
      {
        id: "sym-vertigo",
        englishName: "Vertigo on rising from bed",
        urduName: "بستر سے اٹھنے پر چکر آنا",
        category: "Neurological Complaints",
      },
      {
        id: "sym-cough",
        englishName: "Teasing cough",
        urduName: "گدگدی یا خراش پیدا کرنے والی کھانسی",
        category: "Cough and Throat",
        urduAliases: "خشک کھانسی",
        transliteration: "kharash wali khansi",
      },
      {
        id: "sym-head",
        englishName: "Headache worse from sunlight",
        urduName: "سر درد (دھوپ سے شدت)",
        category: "Headache and Migraine",
        urduAliases: "دردِ سر",
        transliteration: "sar dard",
      },
    ];

    // 1. Single-char "V" -> Vomiting & Vertigo
    const vMatches = filterClinicalSymptoms(sampleSymptoms, "V");
    assert.equal(vMatches.length, 2);
    assert.ok(vMatches.some((s) => s.id === "sym-vomit"));
    assert.ok(vMatches.some((s) => s.id === "sym-vertigo"));

    // 2. Partial "Vom" -> Vomiting
    const vomMatches = filterClinicalSymptoms(sampleSymptoms, "Vom");
    assert.equal(vomMatches[0]?.id, "sym-vomit");

    // 3. Single-char "C" -> word-start match (cough, colic)
    const cMatches = filterClinicalSymptoms(sampleSymptoms, "C");
    assert.ok(cMatches.some((s) => s.id === "sym-cough"));

    // 4. Complete English symptom
    const exactEng = filterClinicalSymptoms(
      sampleSymptoms,
      "Headache worse from sunlight"
    );
    assert.equal(exactEng[0]?.id, "sym-head");

    // 5. Urdu word ("کھانسی" and "سر")
    const urduCough = filterClinicalSymptoms(sampleSymptoms, "کھانسی");
    assert.equal(urduCough[0]?.id, "sym-cough");
    const urduHead = filterClinicalSymptoms(sampleSymptoms, "سر");
    assert.equal(urduHead[0]?.id, "sym-head");

    // 6. Urdu alias ("الٹیاں") & transliteration ("sar dard")
    const urduAlias = filterClinicalSymptoms(sampleSymptoms, "الٹیاں");
    assert.equal(urduAlias[0]?.id, "sym-vomit");
    const translit = filterClinicalSymptoms(sampleSymptoms, "sar dard");
    assert.equal(translit[0]?.id, "sym-head");

    // 7. Category filtering
    const catFiltered = filterClinicalSymptoms(
      sampleSymptoms,
      "V",
      "Neurological Complaints"
    );
    assert.equal(catFiltered.length, 1);
    assert.equal(catFiltered[0]?.id, "sym-vertigo");

    // 8. No results state
    const none = filterClinicalSymptoms(sampleSymptoms, "ZzzNonExistentSymptom");
    assert.equal(none.length, 0);

    // 9. Existing Chief Complaints autocomplete still works
    __setTestSessionToken(docAToken);
    const ccOptions = await getChiefComplaintOptions();
    const ccMatches = filterChiefComplaints(ccOptions, "Head");
    assert.ok(ccMatches.some((c) => c.name === "Headache"));
  });

  await runTest("7. Comparative Remedy Evidence Deduplication: 5 repeated refs collapse to unique book/page cards & never inflate score", async () => {
    const { rankComparativeRemedyEvidence } = await import(
      "../src/lib/comparative-remedy-analysis"
    );

    // Simulate Phytolacca appearing 5 times from Quick Prescriber (3x p.11 DIRECT + 2x p.5 BROAD_ASSOCIATION)
    // across mixed sourceIds ("QUICK_PRESCRIBER" vs KnowledgeSource ID)
    const repeatedEvidence = [
      {
        remedyName: "Phytolacca",
        potency: "30C",
        sourceId: "src-qp-id",
        sourceName: "Quick Prescriber",
        pageNumber: 11,
        originalExcerpt: "Tonsilitis - Phytolacca 30C",
        symptomMatched: "Tonsilitis",
        evidenceStrength: "DIRECT" as const,
      },
      {
        remedyName: "Phytolacca",
        potency: "30C",
        sourceId: "QUICK_PRESCRIBER",
        sourceName: "Quick Prescriber",
        pageNumber: 11,
        originalExcerpt: "Tonsilitis - Phytolacca 30C",
        symptomMatched: "Tonsilitis",
        evidenceStrength: "DIRECT" as const,
      },
      {
        remedyName: "Phytolacca",
        potency: "30C",
        sourceId: "src-qp-id",
        sourceName: "Quick Prescriber",
        pageNumber: 11,
        originalExcerpt: "Tonsilitis - Phytolacca 30C",
        symptomMatched: "Tonsilitis",
        evidenceStrength: "BROAD_ASSOCIATION" as const,
      },
      {
        remedyName: "Phytolacca",
        potency: null,
        sourceId: "src-qp-id",
        sourceName: "Quick Prescriber",
        pageNumber: 5,
        originalExcerpt: "Swollen, burning sensation (throat) - Phytolacca",
        symptomMatched: "Throat burning",
        evidenceStrength: "BROAD_ASSOCIATION" as const,
      },
      {
        remedyName: "Phytolacca",
        potency: null,
        sourceId: "QUICK_PRESCRIBER",
        sourceName: "Quick Prescriber",
        pageNumber: 5,
        originalExcerpt: "Swollen, burning sensation (throat) - Phytolacca",
        symptomMatched: "Throat burning",
        evidenceStrength: "BROAD_ASSOCIATION" as const,
      },
    ];

    const singleCopyEvidence = [repeatedEvidence[0], repeatedEvidence[3]];

    const selected = [
      { englishName: "Tonsilitis" },
      { englishName: "Throat burning" },
      { englishName: "Fever" },
    ];

    const dedupedRun = rankComparativeRemedyEvidence(selected, repeatedEvidence);
    const baselineRun = rankComparativeRemedyEvidence(selected, singleCopyEvidence);

    assert.equal(dedupedRun.deduplicationStats.rawEvidenceCount, 5);
    assert.equal(dedupedRun.deduplicationStats.canonicalEvidenceCount, 2);
    assert.equal(dedupedRun.deduplicationStats.duplicatesRemoved, 3);

    const phyto = dedupedRun.rankedRemedies[0];
    const baselinePhyto = baselineRun.rankedRemedies[0];
    assert.equal(phyto.remedyName, "Phytolacca");
    // Score MUST be identical to single-copy baseline (no inflation or fake multi-book bonus!)
    assert.equal(phyto.correspondenceScore, baselinePhyto.correspondenceScore);
    // Exactly 2 unique page cards (p.11 once, p.5 once)
    assert.equal(phyto.supportingSources.length, 2);
    assert.deepEqual(
      phyto.supportingSources.map((s) => s.pageNumber).sort((a, b) => (a ?? 0) - (b ?? 0)),
      [5, 11]
    );

    // Multiple distinct observations on the SAME page combine into ONE page card
    const multiSamePage = rankComparativeRemedyEvidence(
      [{ englishName: "Tonsilitis" }, { englishName: "Sore throat" }],
      [
        {
          remedyName: "Belladonna",
          potency: "30C",
          sourceId: "src-qp-id",
          sourceName: "Quick Prescriber",
          pageNumber: 11,
          originalExcerpt: "Tonsilitis - Belladonna 30C",
          symptomMatched: "Tonsilitis",
          evidenceStrength: "DIRECT",
        },
        {
          remedyName: "Belladonna",
          potency: "200C",
          sourceId: "src-qp-id",
          sourceName: "Quick Prescriber",
          pageNumber: 11,
          originalExcerpt: "Sore throat - Belladonna 200C",
          symptomMatched: "Sore throat",
          evidenceStrength: "DIRECT",
        },
      ]
    );
    assert.equal(multiSamePage.rankedRemedies[0].supportingSources.length, 1);
    assert.equal(multiSamePage.rankedRemedies[0].supportingSources[0].excerpts.length, 2);
    assert.equal(
      multiSamePage.rankedRemedies[0].supportingSources[0].matchedSymptoms.length,
      2
    );
  });

  await runTest("8. Global Deduplication Repair: consolidates true duplicates & preserves distinct modalities/lateralities", async () => {
    const { runGlobalDeduplicationRepair } = await import(
      "../src/lib/global-deduplication"
    );

    // Seed two clinically distinct symptoms with identical base name but opposite modalities -> MUST NOT merge
    await db.clinicalSymptom.createMany({
      data: [
        {
          tenantId: null,
          englishName: "Headache modality test",
          urduName: "سر درد حرکت سے شدت",
          category: "Headache and Migraine",
          aggravatingFactors: "motion",
          scopeKey: "global:headache-agg-motion-test",
          isActive: true,
        },
        {
          tenantId: null,
          englishName: "Headache modality test",
          urduName: "سر درد حرکت سے افاقہ",
          category: "Headache and Migraine",
          amelioratingFactors: "motion",
          scopeKey: "global:headache-amel-motion-test",
          isActive: true,
        },
      ],
    });

    // Seed two true exact duplicate ClinicalSymptom records (same modalities & normalized name)
    await db.clinicalSymptom.createMany({
      data: [
        {
          tenantId: null,
          englishName: "Back Pain Test",
          urduName: "کمر درد",
          category: "Joint and Back Pain",
          scopeKey: "global:back-pain-dup-1",
          isActive: true,
        },
        {
          tenantId: null,
          englishName: "Back Pain Test",
          urduName: "کمر کا درد",
          category: "Joint and Back Pain",
          scopeKey: "global:back-pain-dup-2",
          isActive: true,
        },
      ],
    });

    const repairReport = await runGlobalDeduplicationRepair();
    assert.ok(repairReport.duplicateSymptomsConsolidated >= 1);

    // Distinct modalities preserved (still 2 records!)
    const distinctAfter = await db.clinicalSymptom.findMany({
      where: { englishName: "Headache modality test" },
    });
    assert.equal(distinctAfter.length, 2);

    // Exact duplicates consolidated to 1 canonical record!
    const consolidatedAfter = await db.clinicalSymptom.findMany({
      where: { englishName: "Back Pain Test" },
    });
    assert.equal(consolidatedAfter.length, 1);
  });

  await runTest("9. Aggravating & Relieving Factors Integration: bilingual matching, multi-dimensional ranking, neutrality, contradiction, & alias deduplication", async () => {
    const {
      evaluateTextAgainstModalityFactor,
      rankComparativeRemedyEvidence,
    } = await import("../src/lib/comparative-remedy-analysis");

    // 1 & 2. English & Urdu modality matching + neutrality + contradiction
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "Vomiting worse after meals and fatty food",
        { name: "After meals" },
        "AGGRAVATION"
      ),
      "MATCH"
    );
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "کھانے کے بعد قے میں شدت",
        { name: "After meals" },
        "AGGRAVATION"
      ),
      "MATCH"
    );
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "Stomach pain better by warm drinks",
        { name: "Warm drinks" },
        "AMELIORATION"
      ),
      "MATCH"
    );
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "گرم مشروبات سے افاقہ",
        { name: "Warm drinks" },
        "AMELIORATION"
      ),
      "MATCH"
    );
    // Neutral when not mentioned
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "Headache with throbbing",
        { name: "After meals" },
        "AGGRAVATION"
      ),
      null
    );
    // Opposing evidence -> contradiction
    assert.equal(
      evaluateTextAgainstModalityFactor(
        "Pain better after meals",
        { name: "After meals" },
        "AGGRAVATION"
      ),
      "CONTRADICTION"
    );

    // 3. Remedy matching symptom + BOTH aggravating & relieving factors ranks above symptom-only remedy
    const comparison = rankComparativeRemedyEvidence(
      [{ englishName: "Vomiting" }],
      [
        {
          remedyName: "Arsenicum Album",
          sourceId: "b1",
          sourceName: "Boericke Materia Medica",
          pageNumber: 78,
          originalExcerpt: "Vomiting worse after meals; better by warm drinks",
          symptomMatched: "Vomiting",
          evidenceStrength: "DIRECT",
        },
        {
          remedyName: "Arsenicum Album",
          sourceId: "b1",
          sourceName: "Boericke Materia Medica",
          pageNumber: 78,
          originalExcerpt: "Vomiting worse after meals; better by warm drinks",
          symptomMatched: "",
          matchedFactor: "After meals",
          evidenceStrength: "AGGRAVATION_MATCH",
        },
        {
          remedyName: "Arsenicum Album",
          sourceId: "b1",
          sourceName: "Boericke Materia Medica",
          pageNumber: 78,
          originalExcerpt: "Vomiting worse after meals; better by warm drinks",
          symptomMatched: "",
          matchedFactor: "Warm drinks",
          evidenceStrength: "AMELIORATION_MATCH",
        },
        // Duplicate alias for After meals must NOT inflate score
        {
          remedyName: "Arsenicum Album",
          sourceId: "b1",
          sourceName: "Boericke Materia Medica",
          pageNumber: 78,
          originalExcerpt: "Vomiting worse after meals; better by warm drinks",
          symptomMatched: "",
          matchedFactor: "After eating",
          evidenceStrength: "AGGRAVATION_MATCH",
        },
        {
          remedyName: "Ipecacuanha",
          sourceId: "b1",
          sourceName: "Boericke Materia Medica",
          pageNumber: 345,
          originalExcerpt: "Constant nausea and vomiting",
          symptomMatched: "Vomiting",
          evidenceStrength: "DIRECT",
        },
      ],
      {
        aggravatingFactors: [
          { id: "after-meals", name: "After meals", category: "FOOD" },
          { id: "after-eating-alias", name: "After eating", category: "FOOD" },
        ],
        relievingFactors: [
          { id: "warm-drinks", name: "Warm drinks", category: "FOOD" },
        ],
      }
    );

    assert.equal(comparison.selectedAggravatingFactors.length, 1); // alias deduplicated!
    assert.equal(comparison.rankedRemedies[0].remedyName, "Arsenicum Album");
    assert.equal(comparison.rankedRemedies[0].correspondenceScore, 100);
    assert.equal(comparison.rankedRemedies[1].remedyName, "Ipecacuanha");
    assert.equal(comparison.rankedRemedies[1].correspondenceScore, 50); // 30 / (30 + 15 + 15) = 50%

    // 4. End-to-end server action with custom factor + DB session persistence
    __setTestSessionToken(docAToken);
    const sunSym = await db.clinicalSymptom.findFirst({
      where: { englishName: { contains: "sunlight" } },
    });
    const liveModalitiesRun = await runComparativeRemedyAnalysisAction({
      patientId: patientA.id,
      chiefComplaints: ["Headache"],
      selectedSymptoms: [
        { id: sunSym?.id, englishName: sunSym?.englishName || "Headache worse from sunlight" },
      ],
      aggravatingFactors: [
        { id: "sun", name: "Sunlight", category: "WEATHER" },
        { name: "Bright glare", isCustom: true, category: "CUSTOM" },
      ],
      relievingFactors: [{ id: "rest", name: "Rest", category: "POSITION" }],
    });
    assert.equal(liveModalitiesRun.analysis.insufficientEvidence, false);
    const savedSession = await db.remedyComparisonSession.findUnique({
      where: { id: liveModalitiesRun.sessionId },
    });
    assert.ok(savedSession?.selectedSymptomsJson.includes("Sunlight"));
    assert.ok(savedSession?.selectedSymptomsJson.includes("Rest"));
  });

  await runTest(
    "10. Inline patient registration, duplicate phone protection, tenant isolation & prescription creation",
    async () => {
      __setTestSessionToken(docAToken);

      // 1. Create a new inline patient (Male, with optional address & email)
      const created = await createInlinePatientForPrescription({
        name: "Tariq Mehmood",
        phone: "0300-7654321",
        age: 38,
        gender: "Male",
        address: "Model Town, Lahore",
        email: "tariq@example.com",
      });
      assert.equal(created.success, true);
      if (!created.success) throw new Error("Expected inline patient creation to succeed");
      assert.equal(created.patient.name, "Tariq Mehmood");
      assert.equal(created.patient.gender, "Male");
      assert.equal(created.patient.age, 38);
      assert.equal(created.patient.address, "Model Town, Lahore");
      assert.equal(created.patient.email, "tariq@example.com");
      assert.ok(created.patient.patientNumber.startsWith("PAT-"));

      // 2. Duplicate phone detection (with +92 formatting variant) returns DUPLICATE_FOUND without creating duplicate
      const dupLookup = await findDuplicatePatientByPhone("+923007654321");
      assert.equal(dupLookup?.id, created.patient.id);

      const dupAttempt = await createInlinePatientForPrescription({
        name: "Tariq Duplicate",
        phone: "03007654321",
        age: 39,
        gender: "Male",
      });
      assert.equal(dupAttempt.success, false);
      if (dupAttempt.success) throw new Error("Expected duplicate to be rejected");
      assert.equal(dupAttempt.code, "DUPLICATE_FOUND");
      assert.equal(dupAttempt.existingPatient?.id, created.patient.id);

      // 3. Searchable immediately via searchPatients
      const foundByPhone = await searchPatients("7654321");
      assert.equal(foundByPhone.some((p) => p.id === created.patient.id), true);

      // 4. Tenant isolation: Doctor B cannot detect or search Doctor A's patient
      __setTestSessionToken(docBToken);
      const docBDupLookup = await findDuplicatePatientByPhone("0300-7654321");
      assert.equal(docBDupLookup, null);
      const docBSearch = await searchPatients("Tariq Mehmood");
      assert.equal(docBSearch.some((p) => p.id === created.patient.id), false);

      // 5. Doctor A creates a prescription with the newly registered patient
      __setTestSessionToken(docAToken);
      const rxResult = await createPrescription({
        patientId: created.patient.id,
        prescriptionDate: new Date().toISOString().split("T")[0],
        chiefComplaint: "Migraine",
        clinicalNotes: "Acute unilateral headache",
        generalInstructions: "Rest in quiet dark room",
        followUpDays: 7,
        aggravatingFactors: [],
        relievingFactors: [],
        investigations: [],
        items: [
          {
            medicineName: "Belladonna",
            potency: "30C",
            form: "Globules",
            dose: "4 pills",
            frequency: "TDS",
            duration: "5 days",
            instructions: "Dissolve on tongue",
            sortOrder: 0,
          },
        ],
      });
      assert.ok(rxResult.id);
      assert.equal(rxResult.patientId, created.patient.id);
    }
  );

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} Phase 2 Clinical Symptoms & Comparative Analysis tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
