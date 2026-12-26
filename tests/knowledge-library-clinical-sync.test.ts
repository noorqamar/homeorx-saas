import assert from "node:assert/strict";
import { startEphemeralPostgres } from "./helpers/pg-test-server";
import { __setTranslationAIProvidersForTest, translateClinicalTermToUrduAsync, validateUrduTranslation } from "../src/lib/urdu-medical-translator";

async function run() {
  const englishName = "Pain above left eye, worse after eating, better with pressure.";
  const expected = "بائیں آنکھ کے اوپر درد، کھانے کے بعد تکلیف بڑھ جاتی ہے، دباؤ ڈالنے سے آرام آتا ہے۔";
  assert.equal((await translateClinicalTermToUrduAsync({ englishName })).urduName, expected);
  assert.equal((await translateClinicalTermToUrduAsync({ englishName, existingUrduName: "دستی ترجمہ", existingTranslationStatus: "APPROVED" })).urduName, "دستی ترجمہ");
  assert.equal(validateUrduTranslation("۱۲۳").valid, false);
  let calls = 0;
  const difficult = { englishName: "Unusual burning above the left eye, worse after eating." };
  __setTranslationAIProvidersForTest([
    { name: "partial", translate: async () => ({ urduName: "جلن" }) },
    { name: "complete", translate: async () => { calls++; return { urduName: "بائیں آنکھ کے اوپر غیر معمولی جلن جو کھانے کے بعد بڑھ جاتی ہے۔" }; } },
  ]);
  try {
    const first = await translateClinicalTermToUrduAsync(difficult);
    assert.equal(first.translationSource, "AI_GENERATED");
    assert.deepEqual(await translateClinicalTermToUrduAsync(difficult), first);
    assert.equal(calls, 1);
  } finally { __setTranslationAIProvidersForTest(null); }
  console.log("Passed Urdu sentence coverage and manual preservation");
  const server = await startEphemeralPostgres();
  process.env.DATABASE_URL = process.env.DIRECT_URL = server.databaseUrl;
  const { db } = await import("../src/lib/db");
  const { processApprovedBook } = await import("../src/lib/approved-book-sync");
  try {
    const source = await db.knowledgeSource.create({ data: { name: "Test book", slug: "sync-test", sourceType: "BOOK", title: "Test", createdBy: "tester" } });
    const sourceId = source.id;
    const version = await db.knowledgeSourceVersion.create({ data: { sourceId, versionNumber: 1, uploadedBy: "tester" } });
    const other = await db.knowledgeSourceVersion.create({ data: { sourceId, versionNumber: 2, uploadedBy: "tester" } });
    const existing = await db.chiefComplaint.create({ data: { name: "Head", scopeKey: "legacy", category: "Preserved", urduName: "سر" } });
    const data = { sourceId, versionId: version.id, categoryName: "HEAD", title: englishName, symptom: englishName, originalText: englishName, sourcePage: 9,
      reviewNotes: JSON.stringify({ urduSymptom: expected, urduCategory: "سر", aggravatingFactors: ["after eating"], relievingFactors: ["with pressure"], timeModalities: ["night"], concomitants: ["nausea"] }) };
    await db.knowledgeEntry.createMany({ data: [
      { ...data, entryKey: "a", verificationStatus: "APPROVED" }, { ...data, entryKey: "b", sourcePage: 11, verificationStatus: "APPROVED" },
      { ...data, entryKey: "c", symptom: "Pending" }, { ...data, entryKey: "d", versionId: other.id, verificationStatus: "APPROVED" },
    ] });
    const preview = await processApprovedBook(sourceId, version.id);
    assert.deepEqual(preview, { complaints: 0, symptoms: 1, matched: 1, references: 4, skipped: 0 });
    assert.equal(await db.clinicalSymptom.count(), 0);
    assert.deepEqual(await processApprovedBook(sourceId, version.id, "tester"), preview);
    const symptom = await db.clinicalSymptom.findFirstOrThrow({ include: { complaintLinks: true } });
    assert.deepEqual([symptom.urduName, symptom.aggravatingFactors, symptom.amelioratingFactors, symptom.timeConditions, symptom.concomitantSymptoms], [expected, "after eating", "with pressure", "night", "nausea"]);
    assert.equal(symptom.complaintLinks[0].chiefComplaintId, existing.id);
    assert.equal((await processApprovedBook(sourceId, version.id, "tester")).references, 0);
    assert.deepEqual(await db.chiefComplaint.findUnique({ where: { id: existing.id } }), existing);
    assert.equal(await db.symptomSourceReference.count(), 2);
    assert.equal(await db.knowledgeAuditLog.count(), 2);
    const originalSymptom = await db.clinicalSymptom.findUniqueOrThrow({ where: { id: symptom.id } });
    await db.knowledgeEntry.create({ data: { ...data, entryKey: "later", categoryName: "Migraine", verificationStatus: "APPROVED" } });
    const later = await processApprovedBook(sourceId, version.id, "tester");
    assert.equal(later.complaints, 1);
    assert.equal(later.symptoms, 0);
    assert.equal(later.matched, 1);
    assert.deepEqual(await db.clinicalSymptom.findUnique({ where: { id: symptom.id } }), originalSymptom);
    await assert.rejects(() => processApprovedBook("other-source", version.id, "tester"));
    console.log("Passed transactional preview, sync, provenance, modalities, replay and existing-record safety");
  } finally { await db.$disconnect(); await server.stop(); }
}
run().catch(error => { console.error(error); process.exit(1); });
