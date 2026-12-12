import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  classifyKnowledgePage,
  extractClinicalModalities,
  parseKnowledgePageEntries,
} from "../src/lib/knowledge-ingestion";

async function run() {
  // 1 & 9. Page-level quality classification (Cover, TOC, Duplicate, OCR, Low Quality, Clinical)
  const seen = new Set<string>();
  const c1 = classifyKnowledgePage(1, "a age . : a fy =— = ) Dr Suman Dhama_Se", seen);
  assert.equal(c1.category, "COVER_OR_NOISE");
  assert.equal(c1.shouldExtractClinical, false);

  const tocText = "+ CONTENTS +\nHAEMATURIA\t126\nHAEMORRHOIDS\t54, 127\nHEADACHE\t131";
  const c2 = classifyKnowledgePage(2, tocText, seen);
  assert.equal(c2.category, "TABLE_OF_CONTENTS");
  assert.equal(c2.shouldExtractClinical, false);

  const c3 = classifyKnowledgePage(3, tocText, seen);
  assert.equal(c3.category, "DUPLICATE_CONTENT");
  assert.equal(c3.shouldExtractClinical, false);

  const c4 = classifyKnowledgePage(
    4,
    "BRONCHITIS (CHRONIC)\nBURNS\nCANCER\nCHOLERA\nCONSTIPATION\nCONVULSIONS",
    seen
  );
  assert.equal(c4.category, "TABLE_OF_CONTENTS");
  assert.equal(c4.shouldExtractClinical, false);

  const cOcr = classifyKnowledgePage(10, "   ", seen);
  assert.equal(cOcr.category, "OCR_REQUIRED");
  assert.equal(cOcr.shouldExtractClinical, false);
  console.log("✅ TEST 1-2: Page quality classification & duplicate TOC exclusion verified");

  // 2, 3, 4, 5, 6, 7, 10. Three-column row parsing, OCR bullet safeguard, potency Q preservation, modalities & provenance
  const page250Text = [
    "+ Homoropatuy: THE COMPLETE HANDBOOK +",
    "SCIATICA",
    "Symptoms\tRemedy\tFrequency",
    "And Doses",
    "Q Left-sided sciatica; worse on beginning to\tPulsatilla\t200 4 hourly",
    "move; relieved by gentle motion; better by",
    "rubbing and from pressure. Worse in the",
    "evening, night and in a warm room; better",
    "in open air",
    "Q For hook worms\tChenopodium Q\t4 hourly",
    "+ 250 +",
  ].join("\n");

  const parsed = parseKnowledgePageEntries(page250Text, 250, "General Reference");
  assert.equal(parsed.pageCategory, "CLINICAL_CONTENT");
  assert.equal(parsed.lastCategory, "Sciatica");
  assert.equal(parsed.entries.length, 2);

  // Entry 1: Sciatica + Pulsatilla 200 4 hourly + modalities
  const e1 = parsed.entries[0];
  assert.equal(e1.categoryName, "Sciatica");
  assert.equal(e1.sourcePage, 250);
  assert.ok(!e1.symptom.startsWith("Q "), "Leading OCR bullet Q should be stripped");
  assert.ok(e1.symptom.includes("Left-sided sciatica"));
  assert.equal(e1.remedies[0].remedyName, "Pulsatilla");
  assert.equal(e1.remedies[0].potency, "200");
  assert.ok(e1.remedies[0].frequency?.includes("4 hourly"));
  const meta1 = JSON.parse(e1.reviewNotes || "{}");
  assert.equal(meta1.chiefComplaint, "Sciatica");
  assert.equal(meta1.extractionMethod, "TABLE_3COL");
  assert.ok(meta1.aggravatingFactors.some((a: string) => /beginning to move|warm room/i.test(a)));
  assert.ok(meta1.relievingFactors.some((r: string) => /gentle motion|open air|rubbing/i.test(r)));
  assert.ok(meta1.timeModalities.includes("Evening"));
  assert.ok(meta1.timeModalities.includes("Night"));

  // Entry 2: Potency Q preserved in Remedy column!
  const e2 = parsed.entries[1];
  assert.equal(e2.remedies[0].remedyName, "Chenopodium");
  assert.equal(e2.remedies[0].potency, "Q");
  assert.ok(e2.remedies[0].frequency?.includes("4 hourly"));
  console.log("✅ TEST 3-7: 3-column parsing, OCR bullet safeguard, Q potency & modalities verified");

  // 7b. Exact user screenshot format: ABDOMINAL PAIN -> Bryonia 30 or 200 -> 2 hourly (3)
  const abdominalPage = [
    "ABDOMINAL PAIN",
    "(See Colic Also)",
    "Symptoms\tRemedy\tFrequency And Doses",
    "☆ Violent pains; better hard pressure;\tColocynth. 30\t3 hourly",
    "umbilical region",
    "□ Food lies like a stone in the stomach; stools\tBryonia 30 or 200\t2 hourly (3)",
    "hard, constipated; desire to lie quietly",
  ].join("\n");
  const parsedAbd = parseKnowledgePageEntries(abdominalPage, 10, "General Reference");
  assert.equal(parsedAbd.lastCategory, "Abdominal Pain");
  assert.equal(parsedAbd.entries.length, 2);
  assert.equal(parsedAbd.entries[0].remedies[0].remedyName, "Colocynth");
  assert.equal(parsedAbd.entries[0].remedies[0].potency, "30");
  assert.equal(parsedAbd.entries[0].remedies[0].frequency, "3 hourly");
  assert.equal(parsedAbd.entries[1].remedies[0].remedyName, "Bryonia");
  assert.equal(parsedAbd.entries[1].remedies[0].potency, "30 OR 200");
  assert.equal(parsedAbd.entries[1].remedies[0].frequency, "2 hourly (3)");
  console.log("✅ TEST 7b: ABDOMINAL PAIN + Bryonia 30 or 200 + 2 hourly (3) verified");

  // 8. Standalone modality extraction
  const mods = extractClinicalModalities(
    "Throat pain worse cold air and at 3 a.m.; better warm water; accompanied by dry cough."
  );
  assert.ok(mods.aggravatingFactors.some((a) => /cold air/i.test(a)));
  assert.ok(mods.relievingFactors.some((r) => /warm water/i.test(r)));
  assert.ok(mods.timeModalities.some((t) => /3 a\.?m\.?/i.test(t)));
  assert.ok(mods.concomitants.some((c) => /dry cough/i.test(c)));
  console.log("✅ TEST 8: Symptom-modality-concomitant relationships preserved");

  // 9. Staging isolation & idempotency contract verification
  const ingSrc = fs.readFileSync(
    path.join(process.cwd(), "src/lib/knowledge-ingestion.ts"),
    "utf8"
  );
  assert.ok(ingSrc.includes("reprocessKnowledgeDocumentStaging"));
  assert.ok(ingSrc.includes('verificationStatus: "REVIEW_REQUIRED"'));
  assert.ok(ingSrc.includes('reviewStatus: "PENDING"'));
  assert.ok(!ingSrc.includes("db.chiefComplaint.create("));
  assert.ok(!ingSrc.includes("db.clinicalSymptom.create("));
  assert.ok(!ingSrc.includes("db.quickPrescriberEntry.create("));
  console.log("✅ TEST 9: Staging isolation & existing repository protection verified");

  console.log("\n🎉 All Knowledge Library extraction quality & staging tests passed!");
}

run().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
