const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function audit() {
  const treatSrc = fs.readFileSync("src/data/treatments.ts", "utf8");
  const treatments = [...treatSrc.matchAll(/slug:\s*"([^"]+)",\s*\r?\n\s*title:\s*"([^"]+)",\s*\r?\n\s*category:\s*"([^"]+)"/g)].map(
    (m) => ({ slug: m[1], title: m[2], category: m[3] })
  );

  const overviewFiles = [
    "src/data/overviews-skin-women.ts",
    "src/data/overviews-digestive-resp.ts",
    "src/data/overviews-joints-general.ts",
  ];
  const combinedOverviews = overviewFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const componentSrc = fs.readFileSync("src/components/public/condition-overview.tsx", "utf8");
  const overviewIndexSrc = fs.readFileSync("src/data/condition-overviews.ts", "utf8");
  const pageSrc = fs.readFileSync("src/app/treatments/[slug]/page.tsx", "utf8");

  const primaryHashes = new Map();
  const failures = [];

  for (const t of treatments) {
    const primaryImg = path.join("public/images/treatments", `${t.slug}-primary.webp`);
    const secondaryImg = path.join("public/images/treatments", `${t.slug}-secondary.webp`);

    if (!fs.existsSync(primaryImg)) failures.push(`${t.slug}: missing primary image`);
    else {
      const hash = crypto.createHash("md5").update(fs.readFileSync(primaryImg)).digest("hex");
      if (primaryHashes.has(hash)) {
        failures.push(`${t.slug}: duplicate primary image hash shared with ${primaryHashes.get(hash)}`);
      }
      primaryHashes.set(hash, t.slug);
    }

    if (!fs.existsSync(secondaryImg)) failures.push(`${t.slug}: missing secondary image`);

    // Extract the condition block cleanly from overview files
    const keyPattern = new RegExp(`(?:"${t.slug}"|\\b${t.slug}):\\s*\\{([\\s\\S]*?)\\r?\\n  \\},`);
    const match = combinedOverviews.match(keyPattern);
    if (!match) {
      failures.push(`${t.slug}: missing ConditionOverview object`);
      continue;
    }

    const block = match[1];
    const hasField = (name) => new RegExp(`${name}:\\s*`).test(block);
    for (const field of [
      "whatIs",
      "causesSummary",
      "causesAndRiskFactors",
      "signsAndSymptoms",
      "urgentCareRedFlags",
      "howAssessed",
      "treatmentAndCareOptions",
      "references",
      "lastReviewed",
    ]) {
      if (!hasField(field)) failures.push(`${t.slug}: missing field ${field}`);
    }

    const urlCount = (block.match(/https:\/\//g) || []).length;
    if (urlCount < 2) failures.push(`${t.slug}: fewer than 2 reference links (${urlCount})`);
  }

  // Verify fixed ethical notices & CTAs exist in template & index
  if (!overviewIndexSrc.includes("Dr. Noor ul Qamar offers personalised homeopathic consultations as part of a broader wellbeing approach.")) {
    failures.push("condition-overviews.ts missing required Homeopathic Consultation notice");
  }
  if (!overviewIndexSrc.includes("For a personalised consultation, contact Dr. Noor ul Qamar Homeopathy Care on WhatsApp or call 03004627881.")) {
    failures.push("condition-overviews.ts missing required Book a Consultation CTA");
  }
  if (!pageSrc.includes("<ConditionOverviewSections") || !pageSrc.includes("<MedicalReferencesSection")) {
    failures.push("treatments/[slug]/page.tsx missing ConditionOverviewSections or MedicalReferencesSection");
  }
  if (!componentSrc.includes("Last medically reviewed:")) {
    failures.push("condition-overview.tsx missing Last medically reviewed label");
  }

  // Language & ethics check
  const allCopy = combinedOverviews + "\n" + treatSrc;
  const devanagari = allCopy.match(/[\u0900-\u097F]/g) || [];
  if (devanagari.length > 0) failures.push(`Found ${devanagari.length} Devanagari/Hindi characters`);

  const overclaims = combinedOverviews.match(/\b(cure|cures|cured|permanent relief|guaranteed|guarantees|root cause of every)\b/gi) || [];
  if (overclaims.length > 0) failures.push(`Found prohibited medical claims in overviews: ${overclaims.join(", ")}`);

  console.log(`Audited ${treatments.length} condition pages.`);
  console.log(`Unique primary images verified: ${primaryHashes.size}/${treatments.length}`);
  console.log(`Audit failures: ${failures.length}`);
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log("ALL 66 CONDITION PAGES PASSED EVIDENCE-BASED CONTENT & IMAGE AUDIT.");
}

audit();
