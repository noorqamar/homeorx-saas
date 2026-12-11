import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  extractClinicalDocumentText,
  MAX_CLINICAL_DOCUMENT_BYTES,
  validateClinicalDocumentBuffer,
} from "../src/lib/clinical-document-extractor";
import {
  detectLanguage,
  extractStructuredClinicalCase,
  matchRepertoryRubricsForItem,
  type ClinicalLibrarySnapshot,
} from "../src/lib/clinical-case-intake";
import {
  classifyMicrophoneError,
  queryMicrophonePermission,
  verifyAndReleaseMicrophone,
} from "../src/lib/microphone-permission";

const MOCK_LIBRARY: ClinicalLibrarySnapshot = {
  chiefComplaints: [
    {
      id: "cc-headache",
      name: "Headache",
      urduName: "سر درد",
      synonyms: "migraine, cephalalgia",
      urduAliases: "آدھے سر کا درد",
    },
    {
      id: "cc-cough",
      name: "Cough",
      urduName: "کھانسی",
      synonyms: "dry cough, teasing cough",
    },
  ],
  clinicalSymptoms: [
    {
      id: "sym-throbbing",
      englishName: "Throbbing pain in temples",
      urduName: "کنپٹیوں میں دھڑکتا ہوا درد",
      category: "Head",
      englishAliases: "pulsating headache",
    },
  ],
  aggravatingFactors: [
    { id: "agg-sun", name: "Sunlight", urduName: "دھوپ" },
    { id: "agg-motion", name: "Motion", urduName: "حرکت" },
    { id: "agg-heat", name: "Heat", urduName: "گرمی" },
  ],
  relievingFactors: [
    { id: "rel-rest", name: "Rest", urduName: "آرام" },
    { id: "rel-dark", name: "Dark room", urduName: "اندھیرا کمرہ" },
    { id: "rel-heat", name: "Heat", urduName: "گرمی" },
  ],
};

async function runTests() {
  let passed = 0;
  function check(name: string, fn: () => void | Promise<void>) {
    return Promise.resolve(fn()).then(() => {
      passed++;
      console.log(`✅ ${name}`);
    });
  }

  // 1. Document validation tests
  await check("DOC-1: Reject unsupported file extension (.exe)", () => {
    const res = validateClinicalDocumentBuffer({
      fileName: "malware.exe",
      declaredMime: "application/octet-stream",
      buffer: Buffer.from("MZtest"),
    });
    assert.equal(res.valid, false);
    assert.match(res.error || "", /Unsupported file type/i);
  });

  await check("DOC-2: Reject corrupted PDF without %PDF- signature", async () => {
    const res = await extractClinicalDocumentText({
      fileName: "broken.pdf",
      declaredMime: "application/pdf",
      buffer: Buffer.from("NOT_A_PDF_HEADER"),
    });
    assert.equal(res.status, "FAILED");
    assert.match(res.errorMessage || "", /Corrupted or invalid PDF/i);
  });

  await check("DOC-3: Reject corrupted DOCX without PK ZIP signature", async () => {
    const res = await extractClinicalDocumentText({
      fileName: "broken.docx",
      declaredMime:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: Buffer.from("NOT_A_ZIP"),
    });
    assert.equal(res.status, "FAILED");
    assert.match(res.errorMessage || "", /Corrupted or invalid DOCX/i);
  });

  await check("DOC-4: Reject empty file", () => {
    const res = validateClinicalDocumentBuffer({
      fileName: "empty.txt",
      declaredMime: "text/plain",
      buffer: Buffer.alloc(0),
    });
    assert.equal(res.valid, false);
    assert.match(res.error || "", /empty/i);
  });

  await check("DOC-5: Reject oversized file > 8 MB", () => {
    const oversized = Buffer.alloc(MAX_CLINICAL_DOCUMENT_BYTES + 1, 0x41);
    const res = validateClinicalDocumentBuffer({
      fileName: "huge.txt",
      declaredMime: "text/plain",
      buffer: oversized,
    });
    assert.equal(res.valid, false);
    assert.match(res.error || "", /8 MB/i);
  });

  await check("DOC-6: Extract valid TXT clinical report cleanly", async () => {
    const res = await extractClinicalDocumentText({
      fileName: "patient-lab.txt",
      declaredMime: "text/plain",
      buffer: Buffer.from("History of diabetes. HbA1c 7.4%. Severe throbbing pain in temples."),
    });
    assert.equal(res.status, "EXTRACTED");
    assert.match(res.extractedText, /HbA1c 7\.4%/);
  });

  await check("DOC-7: Image JPG passes magic-byte check and requests client OCR", async () => {
    const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const res = await extractClinicalDocumentText({
      fileName: "scan.jpg",
      declaredMime: "image/jpeg",
      buffer: jpgHeader,
    });
    assert.equal(res.status, "OCR_REQUIRED");
    assert.equal(res.ocrRequired, true);
  });

  await check("DOC-8: Image PNG passes magic-byte check and requests client OCR", async () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const res = await extractClinicalDocumentText({
      fileName: "lab-scan.png",
      declaredMime: "image/png",
      buffer: pngHeader,
    });
    assert.equal(res.status, "OCR_REQUIRED");
    assert.equal(res.ocrRequired, true);
  });

  await check("DOC-9: Reject corrupted PNG without PNG magic-byte signature", async () => {
    const res = await extractClinicalDocumentText({
      fileName: "fake.png",
      declaredMime: "image/png",
      buffer: Buffer.from("NOT_A_PNG"),
    });
    assert.equal(res.status, "FAILED");
    assert.match(res.errorMessage || "", /Corrupted or invalid PNG/i);
  });

  // 2. Clinical extraction & bilingual NLP tests
  await check("EXT-1: Extract all 8 clinical categories with strict separation & traceability", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript:
          "Headache since morning. Throbbing pain in temples. Worse in sunlight. Better from rest. Accompanied by nausea.",
        manualNotes:
          "Anxiety and restlessness before exams. Increased thirst for cold water.",
        documents: [
          {
            fileName: "cbc-report.txt",
            extractedText: "History of hypertension. Taking Amlodipine 5mg daily.",
          },
        ],
        patientContext: {
          patientId: "pat-1",
          allergies: "Penicillin allergy",
        },
      },
      MOCK_LIBRARY
    );

    assert.equal(
      result.categories.chiefComplaints.some((c) => c.matchedName === "Headache"),
      true
    );
    assert.equal(
      result.categories.clinicalSymptoms.some(
        (s) => s.matchedId === "sym-throbbing" && s.sourceLabel === "Voice Narration"
      ),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => a.matchedName === "Sunlight"),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => r.matchedName === "Rest"),
      true
    );
    assert.equal(
      result.categories.concomitantSymptoms.some((c) => /nausea/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.mentalEmotionalSymptoms.some((m) => /anxiety/i.test(m.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /thirst/i.test(g.text)),
      true
    );
    assert.equal(result.categories.medicalHistory.length >= 2, true);
    assert.equal(
      result.categories.medicalHistory.some((h) => h.sourceType === "PATIENT_HISTORY"),
      true
    );
  });

  await check("EXT-2: Do NOT invent mental or general symptoms when absent", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "Headache worse from motion.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.categories.mentalEmotionalSymptoms.length, 0);
    assert.equal(result.categories.generalSymptoms.length, 0);
  });

  await check("EXT-3: Detect conflicting modalities and conflicting thirst across sources", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "Worse from heat. Increased thirst.",
        manualNotes: "Better from heat. Thirstless.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.conflicts.length >= 2, true);
  });

  await check("EXT-4: Mixed Urdu + English clinical narration matching", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "سر درد اور کھانسی. گھبراہٹ اور بے چینی. پیاس زیادہ لگتی ہے.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.categories.chiefComplaints.length >= 1, true);
    assert.equal(result.categories.mentalEmotionalSymptoms.length >= 1, true);
    assert.equal(result.categories.generalSymptoms.length >= 1, true);
  });

  await check("EXT-5: Flag unknown chief complaint as new candidate", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "Sore throat",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.categories.chiefComplaints.some(
        (c) => c.isNewCandidate === true && /sore throat/i.test(c.text)
      ),
      true
    );
  });

  await check("EXT-6: Duplicate suppression across Voice + Doctor Notes + Document sources", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "Headache. Worse in sunlight. Throbbing pain in temples.",
        manualNotes: "Migraine. Worse in sunlight. Throbbing pain in temples.",
        documents: [
          {
            fileName: "summary.txt",
            extractedText: "Headache. Worse in sunlight.",
          },
        ],
      },
      MOCK_LIBRARY
    );
    const headacheMatches = result.categories.chiefComplaints.filter(
      (c) => c.matchedName === "Headache"
    );
    const sunlightMatches = result.categories.aggravatingFactors.filter(
      (a) => a.matchedName === "Sunlight"
    );
    const throbbingMatches = result.categories.clinicalSymptoms.filter(
      (s) => s.matchedId === "sym-throbbing"
    );
    assert.equal(headacheMatches.length, 1);
    assert.equal(sunlightMatches.length, 1);
    assert.equal(throbbingMatches.length, 1);
  });

  await check("EXT-7: Roman Urdu + Urdu + English mixed extraction & modality separation", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript:
          "Sar dard. Bukhar. Khansi. Ghabrahat aur bechaini. Pyas kam lagti hai. Bhook nahi lagti. Neend kharab hai. Thakan mehsoos hoti hai.",
        manualNotes:
          "Dhoop se barh jata hai. Aaram milta hai rest se. سر درد اور کھانسی.",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /sar dard|headache/i.test(c.sourceText || c.text)),
      true
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /bukhar|fever/i.test(c.sourceText || c.text)),
      true
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /khansi|cough/i.test(c.sourceText || c.text)),
      true
    );
    assert.equal(
      result.categories.mentalEmotionalSymptoms.some((m) => /ghabrahat|anxiety/i.test(m.sourceText || m.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /pyas|thirst/i.test(g.sourceText || g.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /bhook|appetite/i.test(g.sourceText || g.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /neend|sleep/i.test(g.sourceText || g.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /thakan|fatigue|weakness/i.test(g.sourceText || g.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /barh jata|sunlight/i.test(a.sourceText || a.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /aaram milta|rest/i.test(r.sourceText || r.text)),
      true
    );
    // Modality clauses must NOT leak into clinicalSymptoms
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /barh jata|aaram milta/i.test(s.sourceText || s.text)),
      false
    );
  });

  await check("EXT-8: Conflicting modalities + missing/unclear document warning (ocrRequired: true)", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "Worse from motion. Left-sided pain.",
        manualNotes: "Better from motion? No, better from rest. Right-sided pain.",
        documents: [
          {
            fileName: "scanned-rx.png",
            extractedText: "",
            ocrRequired: true,
          },
        ],
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.missingOrUnclear.some((w) => /scanned-rx\.png/i.test(w) && /OCR/i.test(w)),
      true
    );
    assert.equal(
      result.conflicts.some((c) => /laterality/i.test(c.description)),
      true
    );
  });

  // 3. API route security & tenant-isolation contract checks
  await check("SEC-1: analyze & extract-document routes enforce RBAC, origin check, rate limit, tenantId & zero-PHI audit", () => {
    const analyzePath = path.join(
      process.cwd(),
      "src/app/api/clinical-intake/analyze/route.ts"
    );
    const extractPath = path.join(
      process.cwd(),
      "src/app/api/clinical-intake/extract-document/route.ts"
    );
    const analyzeSrc = fs.readFileSync(analyzePath, "utf8");
    const extractSrc = fs.readFileSync(extractPath, "utf8");

    for (const [label, src] of [
      ["analyze/route.ts", analyzeSrc],
      ["extract-document/route.ts", extractSrc],
    ] as const) {
      assert.match(src, /assertSameOriginRequest\(request\)/, `${label} missing origin check`);
      assert.match(src, /requireApprovedDoctor\(\)/, `${label} missing approved doctor guard`);
      assert.match(src, /checkEndpointRateLimit\(/, `${label} missing rate limiting`);
      assert.match(src, /recordAuditLog\(/, `${label} missing audit logging`);
      const auditMatch = src.match(/recordAuditLog\(\{[\s\S]*?\}\);/);
      assert.ok(auditMatch, `${label} missing recordAuditLog payload`);
      assert.doesNotMatch(
        auditMatch[0],
        /(?:extractedText|voiceTranscript|manualNotes|fileName|patientName)\s*:/i,
        `${label} must not log raw PHI fields in audit metadata`
      );
    }

    // Tenant isolation on patient lookup in analyze/route.ts
    assert.match(analyzeSrc, /tenantId:\s*session\.tenantId/, "analyze/route.ts must scope patient lookup by session.tenantId");
  });

  // 4. Microphone permission & lifecycle tests
  await check("MIC-1: classifyMicrophoneError handles all 8 required browser/hardware errors", () => {
    const expected: Array<[string, boolean]> = [
      ["NotAllowedError", true],
      ["PermissionDeniedError", true],
      ["NotFoundError", false],
      ["DevicesNotFoundError", false],
      ["NotReadableError", false],
      ["NotSupportedError", false],
      ["SecurityError", true],
      ["AbortError", false],
    ];
    for (const [name, isBlocked] of expected) {
      const classified = classifyMicrophoneError({ name });
      assert.equal(classified.code, name);
      assert.equal(classified.isPermissionBlocked, isBlocked);
      assert.ok(classified.message.length > 10);
    }
  });

  await check("MIC-2: queryMicrophonePermission returns state cleanly and falls back when unsupported", async () => {
    assert.equal(await queryMicrophonePermission({}), "unsupported");
    assert.equal(
      await queryMicrophonePermission({
        permissions: { query: async () => ({ state: "granted" }) },
      }),
      "granted"
    );
    assert.equal(
      await queryMicrophonePermission({
        permissions: { query: async () => ({ state: "prompt" }) },
      }),
      "prompt"
    );
    assert.equal(
      await queryMicrophonePermission({
        permissions: { query: async () => ({ state: "denied" }) },
      }),
      "denied"
    );
    assert.equal(
      await queryMicrophonePermission({
        permissions: {
          query: async () => {
            throw new Error("not supported");
          },
        },
      }),
      "unsupported"
    );
  });

  await check("MIC-3: verifyAndReleaseMicrophone stops temporary MediaStream tracks cleanly", async () => {
    let stopped = false;
    const res = await verifyAndReleaseMicrophone({
      mediaDevices: {
        getUserMedia: async () => ({
          getAudioTracks: () => [{ stop: () => { stopped = true; } }],
          getTracks: () => [{ stop: () => { stopped = true; } }],
        }),
      },
    });
    assert.equal(res.ok, true);
    assert.equal(stopped, true);
  });

  await check("MIC-4: next.config.ts allows microphone=(self) instead of blocking with microphone=()", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const nextConfigSrc = fs.readFileSync(path.resolve(process.cwd(), "next.config.ts"), "utf8");
    assert.match(nextConfigSrc, /Permissions-Policy[\s\S]*microphone=\(self\)/);
    assert.doesNotMatch(nextConfigSrc, /microphone=\(\)/);
  });

  await check("MIC-5: clinical-case-intake.tsx never auto-starts microphone on mount", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const uiSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/prescriptions/clinical-case-intake.tsx"),
      "utf8"
    );
    assert.doesNotMatch(uiSrc, /useEffect\(\s*\(\)\s*=>\s*\{[^}]*startSpeechRecognition/);
    assert.match(uiSrc, /Microphone Access Required/);
    assert.match(uiSrc, /Continue with Manual Notes/);
    assert.match(uiSrc, /Try Again/);
  });

  // 5. Multilingual clinical normalization, decomposition, polarity & regression tests
  await check("EXT-9: Mandatory Roman Urdu sore-throat case decomposes atomically without generic collapse", () => {
    const inputText =
      "Jay Ganesh patient hai jiska gala kharab hai aur gale mein dard hai. Nigalne se dard hota hai aur thandi cheezen khane se masla barh jata hai.";
    const result = extractStructuredClinicalCase(
      { voiceTranscript: inputText },
      MOCK_LIBRARY
    );

    assert.equal(
      result.categories.chiefComplaints.some((c) => /^Sore throat$/i.test(c.text)),
      true,
      "Expected Chief Complaint 'Sore throat'"
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /^Throat pain$/i.test(s.text)),
      true,
      "Expected Clinical Symptom 'Throat pain'"
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /^Pain on swallowing$/i.test(s.text)),
      true,
      "Expected Clinical Symptom 'Pain on swallowing'"
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) =>
        /Worse from consuming cold food or drinks/i.test(a.text)
      ),
      true,
      "Expected Aggravating Factor 'Worse from consuming cold food or drinks'"
    );
    assert.equal(
      result.categories.relievingFactors.length,
      0,
      "Must NOT invent relieving factors"
    );
    assert.equal(result.originalText.includes(inputText), true);
    assert.ok(result.normalizedEnglish.trim().length > 0);
    assert.equal(
      result.categories.clinicalSymptoms.length >= 2,
      true,
      "Must NOT collapse multiple symptoms into 1 generic item"
    );
  });

  await check("EXT-10: Roman Urdu multi-symptom sentence decomposes into atomic complaints/symptoms", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "Sar mein dard hai aur bukhar bhi hai aur khushk khansi hai.",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /headache/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /fever/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /cough/i.test(c.text)),
      true
    );
    assert.equal(result.categories.chiefComplaints.length >= 3, true);
  });

  await check("EXT-11: Urdu script multi-symptom and relieving modality extraction", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "گلا خراب ہے اور نگلنے سے درد ہوتا ہے۔ گرم پانی سے آرام آتا ہے",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.languageDetected, "urdu");
    assert.equal(
      result.categories.chiefComplaints.some((c) => /sore throat/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /pain on swallowing/i.test(s.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /warm/i.test(r.text)),
      true
    );
  });

  await check("EXT-12: Mixed Urdu + English clinical narration detection and extraction", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript:
          "Patient has severe سر درد since morning, aur تھکاوٹ بھی ہے, worse from sunlight.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.languageDetected, "mixed");
    assert.equal(
      result.categories.chiefComplaints.some((c) => /headache/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.generalSymptoms.some((g) => /fatigue|weakness/i.test(g.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /sunlight/i.test(a.text)),
      true
    );
  });

  await check("EXT-13: Multiple aggravating factors in one sentence split cleanly", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "Worse at night, worse from cold air, and worse from motion.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.categories.aggravatingFactors.length >= 3, true);
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /night/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold air/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /motion/i.test(a.text)),
      true
    );
  });

  await check("EXT-14: Multiple relieving factors in one sentence split cleanly", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "Better from warm drinks, better from rest, and better from pressure.",
      },
      MOCK_LIBRARY
    );
    assert.equal(result.categories.relievingFactors.length >= 3, true);
    assert.equal(
      result.categories.relievingFactors.some((r) => /warm/i.test(r.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /rest/i.test(r.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /pressure/i.test(r.text)),
      true
    );
  });

  await check("EXT-15: Negation and denial set ABSENT/DENIED polarity and approved=false", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "No fever. Bukhar nahi hai. Patient denies nausea.",
      },
      MOCK_LIBRARY
    );
    const allExtracted = [
      ...result.categories.chiefComplaints,
      ...result.categories.clinicalSymptoms,
      ...result.categories.concomitantSymptoms,
    ];
    assert.equal(
      result.categories.chiefComplaints.some((c) => c.approved === true),
      false,
      "Negated fever must NOT appear as an approved positive chief complaint"
    );
    assert.equal(
      allExtracted.some(
        (item) =>
          /fever/i.test(item.text) &&
          item.polarity === "ABSENT" &&
          item.approved === false
      ),
      true
    );
    assert.equal(
      allExtracted.some(
        (item) =>
          /nausea/i.test(item.text) &&
          item.polarity === "DENIED" &&
          item.approved === false
      ),
      true
    );
  });

  await check("EXT-16: Uncertainty markers set UNCERTAIN polarity and LOW confidence", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript: "Maybe worse at night. Shayad raat ko dard barhta hai.",
      },
      MOCK_LIBRARY
    );
    const uncertainItems = [
      ...result.categories.aggravatingFactors,
      ...result.categories.clinicalSymptoms,
    ].filter((i) => i.polarity === "UNCERTAIN");
    assert.equal(uncertainItems.length >= 1, true);
    for (const item of uncertainItems) {
      assert.equal(item.confidence, "LOW");
    }
  });

  await check("EXT-17: Roman Urdu word-order and informal spelling variations (thanda / thandi / barh jata)", () => {
    const result = extractStructuredClinicalCase(
      {
        voiceTranscript:
          "Thanda pani peene se masla barh jata hai. Thandi cheezen khane se masla barh jata hai.",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.categories.aggravatingFactors.length >= 2,
      true,
      "Both thanda and thandi cold-modality variants must extract aggravating factors"
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold drinks/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold food or drinks/i.test(a.text)),
      true
    );
  });

  await check("EXT-18: Medical history and current medications stay separate from current symptoms", () => {
    const result = extractStructuredClinicalCase(
      {
        manualNotes: "Past history of typhoid. Taking paracetamol. Currently has headache.",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      result.categories.medicalHistory.some(
        (h) => /typhoid/i.test(h.text) && h.polarity === "HISTORICAL"
      ),
      true
    );
    assert.equal(
      result.categories.medicalHistory.some(
        (h) => /paracetamol/i.test(h.text) && h.polarity === "HISTORICAL"
      ),
      true
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /headache/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.medicalHistory.some((h) => /headache/i.test(h.text)),
      false
    );
  });

  await check("EXT-19: detectLanguage accurately classifies english, urdu, roman-urdu, and mixed", () => {
    assert.equal(
      detectLanguage("Patient has severe headache and fever since morning."),
      "english"
    );
    assert.equal(detectLanguage("مریض کو سر درد اور بخار ہے"), "urdu");
    assert.equal(
      detectLanguage("Mareez ko sar dard hai aur gala kharab hai"),
      "roman-urdu"
    );
    assert.equal(
      detectLanguage("Patient has سر درد and fever since morning"),
      "mixed"
    );
  });

  await check("EXT-20: Regression check against collapsing multi-observation narration into one giant symptom", () => {
    const paragraph =
      "Patient complains of headache since morning, high fever, dry cough, throat pain on swallowing, worse at night, and better from rest.";
    const result = extractStructuredClinicalCase(
      { voiceTranscript: paragraph },
      MOCK_LIBRARY
    );
    const totalExtracted =
      result.categories.chiefComplaints.length +
      result.categories.clinicalSymptoms.length +
      result.categories.aggravatingFactors.length +
      result.categories.relievingFactors.length;

    assert.equal(
      totalExtracted >= 5,
      true,
      `Expected >= 5 atomic items, got ${totalExtracted}`
    );
    for (const sym of result.categories.clinicalSymptoms) {
      assert.equal(
        sym.text.length < 80,
        true,
        `Clinical symptom should be atomic, got oversized text: "${sym.text}"`
      );
      assert.equal(sym.text.includes(paragraph), false);
    }
  });

  await check("EXT-21: Screenshot regression case (Gala kharab + Thandi Hawa Pade) translates & separates cleanly", () => {
    const raw =
      "Ek patient Hai Jiska na Gala kharab ho jata hai agar Thandi Hawa Pade to uske liye homeopathic medicine suggest karni hai";
    const result = extractStructuredClinicalCase({ voiceTranscript: raw }, MOCK_LIBRARY);

    assert.equal(result.originalText, raw);
    assert.ok(
      /sore throat/i.test(result.normalizedEnglish) && /cold air/i.test(result.normalizedEnglish),
      `Expected fluent Clinical English translation, got: "${result.normalizedEnglish}"`
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /sore throat/i.test(c.text)),
      true,
      `Expected Sore throat in chiefComplaints, got: ${JSON.stringify(result.categories.chiefComplaints)}`
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold air/i.test(a.text)),
      true,
      `Expected cold air in aggravatingFactors, got: ${JSON.stringify(result.categories.aggravatingFactors)}`
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /suggest karni hai|ek patient/i.test(s.text)),
      false,
      "Must NOT dump raw Roman Urdu paragraph into clinicalSymptoms"
    );
  });

  await check("EXT-22: Multi-clause Roman Urdu throat + swallowing + warm water relief segments into 4 categories", () => {
    const raw =
      "Ek patient hai jiska gala kharab ho jata hai agar thandi hawa pade. Usko nigalne se dard hota hai aur garam pani peene se kuch araam milta hai.";
    const result = extractStructuredClinicalCase({ voiceTranscript: raw }, MOCK_LIBRARY);

    assert.ok(
      /sore throat/i.test(result.normalizedEnglish) &&
        /swallowing/i.test(result.normalizedEnglish) &&
        /warm water/i.test(result.normalizedEnglish),
      `Expected complete Clinical English translation, got: "${result.normalizedEnglish}"`
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /sore throat/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /pain on swallowing/i.test(s.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold air/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /warm water/i.test(r.text)),
      true
    );
  });

  await check("EXT-23: Headache + morning + light aggravation + dark room relief without invented symptoms", () => {
    const raw =
      "Patient ko headache hota hai, subah zyada hota hai, roshni se takleef barhti hai aur andhere kamre mein araam milta hai.";
    const result = extractStructuredClinicalCase({ voiceTranscript: raw }, MOCK_LIBRARY);

    assert.equal(
      result.categories.chiefComplaints.some((c) => /headache/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /morning/i.test(a.text)),
      true,
      `Expected morning aggravation, got: ${JSON.stringify(result.categories.aggravatingFactors)}`
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /light/i.test(a.text)),
      true,
      `Expected exposure to light aggravation, got: ${JSON.stringify(result.categories.aggravatingFactors)}`
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /dark room/i.test(r.text)),
      true,
      `Expected dark room relief, got: ${JSON.stringify(result.categories.relievingFactors)}`
    );
    assert.equal(result.categories.mentalEmotionalSymptoms.length, 0);
    assert.equal(result.categories.generalSymptoms.length, 0);
  });

  await check("EXT-24: Editable Translated Clinical Case (English) UI & idempotent assessment transfer", () => {
    const intakeUi = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "prescriptions", "clinical-case-intake.tsx"),
      "utf8"
    );
    const formClient = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "(dashboard)", "prescriptions", "new", "prescription-form-client.tsx"),
      "utf8"
    );
    assert.ok(intakeUi.includes("Translated Clinical Case (English)"));
    assert.ok(intakeUi.includes("Re-extract from Edited English"));
    assert.ok(intakeUi.includes("translated-clinical-case-english"));
    assert.ok(formClient.includes("isPositiveApproved"));
    assert.ok(formClient.includes("handleApplyClinicalIntake"));
  });

  await check("EXT-25: Required Urdu sample case translates to Clinical English & extracts all 5 findings", () => {
    const urduSample =
      "ایک مریض ہے جس کا گلا ٹھنڈی ہوا لگنے سے خراب ہو جاتا ہے۔ ٹھنڈا پانی پینے سے درد بڑھ جاتا ہے اور گرم پانی پینے سے آرام آتا ہے۔ گلے میں خراش بھی محسوس ہوتی ہے۔";
    const result = extractStructuredClinicalCase(
      { voiceTranscript: urduSample },
      {
        ...MOCK_LIBRARY,
        repertoryRubrics: [
          {
            id: "rep-throat-irr",
            section: "THROAT",
            rubric: "Throat irritation",
            source: "Kent Repertory",
            relatedMedicines: "Belladonna, Hepar sulph",
          },
          {
            id: "rep-cold-air",
            section: "GENERALITIES",
            rubric: "Cold air agg",
            source: "Boericke",
            relatedMedicines: "Aconitum napellus, Hepar sulph",
          },
        ],
      }
    );

    assert.equal(result.originalText, urduSample);
    assert.equal(result.languageDetected, "urdu");
    assert.ok(
      /sore throat/i.test(result.normalizedEnglish) &&
        /cold air/i.test(result.normalizedEnglish) &&
        /cold water/i.test(result.normalizedEnglish) &&
        /warm water/i.test(result.normalizedEnglish) &&
        /irritation in the throat/i.test(result.normalizedEnglish),
      `Unexpected Urdu translation: ${result.normalizedEnglish}`
    );
    assert.equal(
      result.categories.chiefComplaints.some((c) => /sore throat/i.test(c.text)),
      true
    );
    assert.equal(
      result.categories.clinicalSymptoms.some((s) => /irritation in the throat/i.test(s.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold air/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.some((a) => /cold water/i.test(a.text)),
      true
    );
    assert.equal(
      result.categories.relievingFactors.some((r) => /warm water/i.test(r.text)),
      true
    );
    assert.equal(
      result.categories.aggravatingFactors.every((a) => Boolean(a.linkedToSymptom)),
      true
    );
  });

  await check("EXT-26: Repertory matching classifies EXACT, STRONG_SEMANTIC, and NO_MATCH without fabrication", () => {
    const lib = {
      ...MOCK_LIBRARY,
      repertoryRubrics: [
        {
          id: "rep-exact",
          section: "THROAT",
          rubric: "Sore throat",
          source: "Kent Repertory",
          relatedMedicines: "Belladonna, Mercurius",
        },
        {
          id: "rep-unrelated",
          section: "EXTREMITIES",
          rubric: "Knee pain while walking",
          source: "Kent Repertory",
          relatedMedicines: "Bryonia",
        },
      ],
      knowledgeEntries: [
        {
          id: "ke-1",
          categoryName: "Throat",
          title: "Throat pain on swallowing",
          symptom: "Pain on swallowing",
          originalText: "Sharp pain in throat on swallowing.",
          sourcePage: 42,
          sourceTitle: "Quick Prescriber",
          remedies: ["Belladonna", "Lachesis"],
        },
      ],
    };

    const exactMatch = matchRepertoryRubricsForItem(
      { text: "Sore throat", normalizedText: "Sore throat", anatomicalLocation: "Throat" },
      lib
    );
    assert.equal(exactMatch.status, "EXACT");
    assert.equal(exactMatch.matches[0]?.rubricId, "rep-exact");

    const keMatch = matchRepertoryRubricsForItem(
      { text: "Pain on swallowing", normalizedText: "Pain on swallowing", anatomicalLocation: "Throat" },
      lib
    );
    assert.equal(keMatch.status, "EXACT");
    assert.equal(keMatch.matches[0]?.pageNumber, 42);
    assert.equal(keMatch.matches[0]?.sourceBook, "Quick Prescriber");

    const noMatch = matchRepertoryRubricsForItem(
      { text: "Zygomatic numbness", normalizedText: "Zygomatic numbness" },
      lib
    );
    assert.equal(noMatch.status, "NO_MATCH");
    assert.equal(noMatch.matches.length, 0);
  });

  await check("EXT-27: Doctor approval & repertory review controls present in clinical-case-intake.tsx", () => {
    const intakeUi = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "prescriptions", "clinical-case-intake.tsx"),
      "utf8"
    );
    assert.ok(intakeUi.includes("Apply Approved Findings to Clinical Assessment"));
    assert.ok(intakeUi.includes("Approve All Proposed"));
    assert.ok(intakeUi.includes("No reliable repertory match found."));
    assert.ok(intakeUi.includes("Accept Rubric"));
  });

  await check("EXT-28: Rejects cross-organ false positives (Breast/Joints/Common cold/Warm room cough)", () => {
    const urduSample =
      "ایک مریض ہے جس کا گلا ٹھنڈی ہوا لگنے سے خراب ہو جاتا ہے۔ ٹھنڈا پانی پینے سے درد بڑھ جاتا ہے اور گرم پانی پینے سے آرام آتا ہے۔ گلے میں خراش بھی محسوس ہوتی ہے۔";
    const noisyLib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      repertoryRubrics: [
        {
          id: "bad-breast",
          section: "Post Partum",
          rubric: "Breast, sore and hard with fever",
          source: "Quick Prescriber",
        },
        {
          id: "bad-joints",
          section: "Extremities",
          rubric: "Pain - Joints, worse cold damp weather",
          source: "Kent",
        },
        {
          id: "bad-nose",
          section: "Nose",
          rubric: "Common cold",
          source: "Quick Prescriber",
        },
        {
          id: "bad-cough",
          section: "Respiratory",
          rubric: "Cough - Dry, hacking on entering warm room",
          source: "Kent",
        },
        {
          id: "good-throat",
          section: "Throat",
          rubric: "Swollen, burning sensation (throat)",
          source: "Quick Prescriber",
        },
      ],
      knowledgeEntries: [],
    };

    const result = extractStructuredClinicalCase({ voiceTranscript: urduSample }, noisyLib);

    const soreThroat = result.categories.chiefComplaints[0];
    assert.ok(soreThroat);
    assert.equal(
      (soreThroat.repertoryMatches || []).some((m) => m.rubricId === "bad-breast"),
      false,
      "Breast rubric must NEVER match Sore Throat"
    );
    assert.equal(
      (soreThroat.repertoryMatches || []).some((m) => m.rubricId === "good-throat"),
      true,
      "Throat rubric should be candidate for Sore Throat"
    );

    for (const agg of result.categories.aggravatingFactors) {
      assert.equal(
        (agg.repertoryMatches || []).some(
          (m) => m.rubricId === "bad-joints" || m.rubricId === "bad-nose"
        ),
        false,
        `Unrelated joint/nose rubric must NEVER match ${agg.text}`
      );
      assert.equal(agg.acceptedRubricId, null);
    }

    for (const rel of result.categories.relievingFactors) {
      assert.equal(
        (rel.repertoryMatches || []).some((m) => m.rubricId === "bad-cough"),
        false,
        "Aggravating warm-room cough rubric must NEVER match warm-water relief"
      );
      assert.equal(rel.repertoryMatchStatus, "NO_MATCH");
      assert.equal(rel.acceptedRubricId, null);
    }
  });

  await check("EXT-29: Speech-artifact Roman Urdu translates cleanly & matches Cold weather while preserving unmatched Sour food", () => {
    const raw =
      "Patient at cold weather can there usko jo hai na woh start ho jata hai aur Iske alava jo hai vah Khatta chijen khane se uska Gala kharab ho jata hai.";
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      aggravatingFactors: [
        ...MOCK_LIBRARY.aggravatingFactors,
        { id: "agg-cw", name: "Cold weather", category: "Temperature and Weather" },
      ],
    };
    const res = extractStructuredClinicalCase({ voiceTranscript: raw }, lib);
    assert.equal(res.originalText, raw);
    assert.equal(
      /\b(jo hai|usko|woh|vah|khatta|chijen|gala kharab|can there)\b/i.test(res.normalizedEnglish),
      false,
      `Found untranslated Roman Urdu in normalizedEnglish: "${res.normalizedEnglish}"`
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-cw" && a.matchedName === "Cold weather"),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => /sour food/i.test(a.text) && !a.matchedId),
      true
    );
  });

  await check("EXT-30: Time modalities preserve Morning improvement vs Evening/Night aggravation direction", () => {
    const raw = "Shaam ko takleef zyada ho jati hai. Subah dard kam hota hai aur raat ko barh jata hai.";
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      aggravatingFactors: [
        { id: "agg-morn", name: "Morning", category: "Time and Periodicity" },
        { id: "agg-eve", name: "Evening", category: "Time and Periodicity" },
        { id: "agg-night", name: "Night", category: "Time and Periodicity" },
      ],
      relievingFactors: [...MOCK_LIBRARY.relievingFactors],
    };
    const res = extractStructuredClinicalCase({ voiceTranscript: raw }, lib);
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-eve" && a.timeModality?.direction === "AGGRAVATION"),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-night" && a.timeModality?.direction === "AGGRAVATION"),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-morn"),
      false,
      "Morning improvement must NEVER be reversed into Morning aggravation"
    );
    assert.equal(
      res.categories.relievingFactors.some((r) => /morning improvement/i.test(r.text) && r.timeModality?.direction === "AMELIORATION"),
      true
    );
  });

  await check("EXT-31: Semantic modality matching maps drinking cold/warm water, dark room, and menstruation to DB records", () => {
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      aggravatingFactors: [
        { id: "agg-cold-drinks", name: "Cold drinks", category: "Food and Digestion" },
        { id: "agg-mens", name: "During menstruation", category: "Other Modalities" },
      ],
      relievingFactors: [
        { id: "rel-warm-drinks", name: "Warm drinks", category: "Food and Drinks" },
        { id: "rel-dark", name: "Darkness", category: "Environmental and Other" },
      ],
    };
    const res = extractStructuredClinicalCase(
      {
        voiceTranscript:
          "Sore throat aggravated by drinking cold water, worse during menstruation, relieved by drinking warm water and resting in a dark room.",
      },
      lib
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-cold-drinks"),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-mens"),
      true
    );
    assert.equal(
      res.categories.relievingFactors.some((r) => r.matchedId === "rel-warm-drinks"),
      true
    );
    assert.equal(
      res.categories.relievingFactors.some((r) => r.matchedId === "rel-dark"),
      true
    );
  });

  await check("EXT-32: Native Urdu-script narration translates completely and extracts Flu, Sore Throat, Cold weather, Cold air, Sour food, and Warm water", () => {
    const urduNarration =
      "اچھا ایک مریض ہے جسے سرد موسم میں فلو شروع ہو جاتا ہے۔ ٹھنڈی ہوا لگنے سے اس کا گلا خراب ہو جاتا ہے۔ کھٹی چیزیں کھانے سے تکلیف بڑھ جاتی ہے اور گرم پانی پینے سے آرام آتا ہے۔";
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      chiefComplaints: [
        ...MOCK_LIBRARY.chiefComplaints,
        { id: "cc-flu", name: "Flu" },
      ],
      aggravatingFactors: [
        ...MOCK_LIBRARY.aggravatingFactors,
        { id: "agg-cw", name: "Cold weather", category: "Temperature and Weather" },
        { id: "agg-ca", name: "Cold air", category: "Temperature and Weather" },
      ],
      relievingFactors: [
        ...MOCK_LIBRARY.relievingFactors,
        { id: "rel-warm-drinks", name: "Warm drinks", category: "Food and Drinks" },
      ],
    };
    const res = extractStructuredClinicalCase({ voiceTranscript: urduNarration }, lib);
    assert.equal(res.languageDetected, "urdu");
    assert.equal(res.originalText, urduNarration);
    assert.equal(/[\u0600-\u06FF]/.test(res.normalizedEnglish), false, "No Urdu fragments may remain in English translation");
    assert.match(res.normalizedEnglish, /flu/i);
    assert.match(res.normalizedEnglish, /sore throat/i);
    assert.match(res.normalizedEnglish, /sour foods/i);
    assert.match(res.normalizedEnglish, /warm water/i);
    assert.equal(
      res.categories.chiefComplaints.some((c) => /flu/i.test(c.text)),
      true,
      "Expected Flu in chiefComplaints"
    );
    assert.equal(
      res.categories.chiefComplaints.some((c) => /sore throat/i.test(c.text)),
      true,
      "Expected Sore Throat in chiefComplaints"
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-cw" || /cold weather/i.test(a.text)),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => a.matchedId === "agg-ca" || /cold air/i.test(a.text)),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => /sour food/i.test(a.text)),
      true
    );
    assert.equal(
      res.categories.relievingFactors.some((r) => r.matchedId === "rel-warm-drinks" || /warm water/i.test(r.text)),
      true
    );
    assert.equal(
      res.categories.aggravatingFactors.some((a) => /warm water/i.test(a.text)),
      false,
      "Warm water relief must never appear in aggravatingFactors"
    );
  });

  await check("EXT-33: Transitional 'In addition' filler does not create a spurious Clinical Symptom", () => {
    const raw =
      "Patient at cold weather can there usko jo hai na woh start ho jata hai aur Iske alava jo hai vah Khatta chijen khane se uska Gala kharab ho jata hai.";
    const res = extractStructuredClinicalCase({ voiceTranscript: raw }, MOCK_LIBRARY);
    assert.equal(
      res.categories.clinicalSymptoms.some((s) => /^in addition$/i.test(s.text.trim())),
      false,
      "'In addition' must never be extracted as a clinical symptom"
    );
  });

  await check("EXT-34: Punjabi Gurmukhi and Hindi Devanagari script detection", () => {
    const punjabiRes = extractStructuredClinicalCase(
      { voiceTranscript: "ਮਰੀਜ਼ ਨੂੰ ਠੰਡੀ ਹਵਾ ਨਾਲ ਗਲਾ ਖਰਾਬ ਹੁੰਦਾ ਹੈ" },
      MOCK_LIBRARY
    );
    assert.equal(punjabiRes.languageDetected, "punjabi");

    const hindiRes = extractStructuredClinicalCase(
      { voiceTranscript: "मरीज को ठंडी हवा से गले में दर्द है" },
      MOCK_LIBRARY
    );
    assert.equal(hindiRes.languageDetected, "hindi");
  });

  await check("MIC-6: Voice language selector defaults to ur-PK and maps Auto / Urdu-first without Roman Urdu fallback", async () => {
    const uiMod = await import("../src/components/prescriptions/clinical-case-intake");
    assert.equal(uiMod.EMPTY_CLINICAL_INTAKE_STATE.speechLang, "ur-PK");
    assert.equal(uiMod.resolveRecognitionLocale("auto"), "ur-PK");
    assert.equal(uiMod.resolveRecognitionLocale("ur-PK"), "ur-PK");
    assert.equal(uiMod.resolveRecognitionLocale("en-PK"), "en-PK");
    assert.equal(uiMod.resolveRecognitionLocale("en-US"), "en-US");
    assert.equal(uiMod.resolveRecognitionLocale("pa-Guru-IN"), "pa-Guru-IN");
    assert.equal(uiMod.resolveRecognitionLocale("hi-IN"), "hi-IN");
  });

  await check("EXT-35: Whole-word chief complaint matching prevents 'Flu' from matching 'Acidity / Acid Reflux'", () => {
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      chiefComplaints: [
        { id: "cc-acidity", name: "Acidity", synonyms: "acid reflux, heartburn", urduName: "تیزابیت" },
        { id: "cc-flu", name: "Flu", synonyms: "influenza, coryza", urduName: "فلو" },
      ],
    };
    const res = extractStructuredClinicalCase(
      { voiceTranscript: "اچھا ایک مریض ہے جسے سرد موسم میں فلو شروع ہو جاتا ہے۔" },
      lib
    );
    assert.equal(
      res.categories.chiefComplaints.some((c) => c.matchedId === "cc-acidity"),
      false,
      "Flu must NEVER match Acidity via 'reflux' substring"
    );
    assert.equal(
      res.categories.chiefComplaints.some((c) => c.matchedId === "cc-flu"),
      true,
      "Flu must match cc-flu"
    );
  });

  await check("EXT-36: Bullet-point Clinical English generation strips conversational intros and preserves hot vs cold direction", () => {
    const urduNarration =
      "اچھا ایک مریض ہے جسے سرد موسم میں فلو شروع ہو جاتا ہے۔ ٹھنڈی ہوا لگنے سے اس کا گلا خراب ہو جاتا ہے۔ کھٹی چیزیں کھانے سے تکلیف بڑھ جاتی ہے اور گرم پانی پینے سے آرام آتا ہے۔";
    const res = extractStructuredClinicalCase({ voiceTranscript: urduNarration }, MOCK_LIBRARY);
    const bulletLines = res.normalizedEnglish.split("\n").filter((l) => l.trim().startsWith("- "));
    assert.ok(bulletLines.length >= 4, `Expected >= 4 bullet lines, got: ${res.normalizedEnglish}`);

    const convRes = extractStructuredClinicalCase(
      {
        manualNotes:
          "There is a patient. Actually, you know, the patient is saying headache worsens in hot weather and better from cold applications.",
      },
      MOCK_LIBRARY
    );
    assert.equal(
      convRes.categories.chiefComplaints.some((c) => /there is a patient|patient is saying|actually|you know/i.test(c.text)),
      false,
      "Conversational intros must never become Chief Complaints"
    );
    assert.equal(
      convRes.categories.clinicalSymptoms.some((s) => /there is a patient|patient is saying|actually|you know/i.test(s.text)),
      false,
      "Conversational intros must never become Clinical Symptoms"
    );
    assert.equal(
      convRes.categories.aggravatingFactors.some((a) => /cold/i.test(a.text)),
      false,
      "Hot weather aggravation must NEVER be swapped to cold"
    );
  });

  await check("EXT-37: Per-bullet modality-to-symptom linking maps Cold weather to Flu and throat modalities to Sore Throat", () => {
    const urduNarration =
      "اچھا ایک مریض ہے جسے سرد موسم میں فلو شروع ہو جاتا ہے۔ ٹھنڈی ہوا لگنے سے اس کا گلا خراب ہو جاتا ہے۔ کھٹی چیزیں کھانے سے تکلیف بڑھ جاتی ہے اور گرم پانی پینے سے آرام آتا ہے۔";
    const lib: ClinicalLibrarySnapshot = {
      ...MOCK_LIBRARY,
      chiefComplaints: [
        ...MOCK_LIBRARY.chiefComplaints,
        { id: "cc-flu", name: "Flu", urduName: "فلو" },
        { id: "cc-st", name: "Sore Throat", urduName: "گلا خراب" },
      ],
    };
    const res = extractStructuredClinicalCase({ voiceTranscript: urduNarration }, lib);
    const cw = res.categories.aggravatingFactors.find((a) => /cold weather/i.test(a.text));
    const ca = res.categories.aggravatingFactors.find((a) => /cold air/i.test(a.text));
    const sf = res.categories.aggravatingFactors.find((a) => /sour food/i.test(a.text));
    const ww = res.categories.relievingFactors.find((r) => /warm water/i.test(r.text));

    assert.equal(cw?.linkedToSymptom, "Flu");
    assert.equal(ca?.linkedToSymptom, "Sore Throat");
    assert.equal(sf?.linkedToSymptom, "Sore Throat");
    assert.equal(ww?.linkedToSymptom, "Sore Throat");

    const unlinkedRes = extractStructuredClinicalCase(
      { manualNotes: "Worse in the evening." },
      MOCK_LIBRARY
    );
    const eve = unlinkedRes.categories.aggravatingFactors.find((a) => /evening/i.test(a.text));
    assert.equal(eve?.linkedToSymptom ?? null, null, "Modality before any complaint must remain unlinked");
  });

  await check("EXT-38: Re-extracting from edited Clinical English bullets updates findings without duplicates", () => {
    const editedBullets = [
      "- The patient reports headache in the morning.",
      "- Headache is worse from light.",
      "- Headache is relieved by resting in a dark room.",
    ].join("\n");
    const res = extractStructuredClinicalCase({ manualNotes: editedBullets }, MOCK_LIBRARY);
    assert.equal(res.categories.chiefComplaints.filter((c) => /headache/i.test(c.text)).length, 1);
    assert.equal(res.categories.aggravatingFactors.some((a) => /light/i.test(a.text)), true);
    assert.equal(res.categories.relievingFactors.some((r) => /dark room/i.test(r.text)), true);
  });

  console.log(`\n🛡️  CLINICAL INTAKE TESTS: ${passed} / ${passed} PASSED`);
}

runTests().catch((err) => {
  console.error("❌ Clinical intake test failed:", err);
  process.exit(1);
});
