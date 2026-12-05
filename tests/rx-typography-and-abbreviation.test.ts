import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  formatBottleMedicineLabel,
  normalizeAbbreviationPunctuation,
} from "../src/lib/medicine-abbreviation";
import { MAX_PREVIEW_ZOOM, stepZoomScale } from "../src/lib/a4-preview";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log("Running Rx Typography & Bottle Label Abbreviation Tests...\n");

test("1. Mandatory Expected Results: Nux Vom., Carbo Veg., Natrum Mur., Calcarea Car.", () => {
  assert.equal(formatBottleMedicineLabel({ medicineName: "Nux Vomica" }), "Nux Vom.");
  assert.equal(formatBottleMedicineLabel({ medicineName: "Carbo Vegetabilis" }), "Carbo Veg.");
  assert.equal(formatBottleMedicineLabel({ medicineName: "Natrum Muriaticum" }), "Natrum Mur.");
  assert.equal(formatBottleMedicineLabel({ medicineName: "Calcarea Carbonica" }), "Calcarea Car.");
  assert.equal(formatBottleMedicineLabel({ medicineName: "Arsenicum Album" }), "Arsenicum Alb.");
  assert.equal(formatBottleMedicineLabel({ medicineName: "Bryonia Alba" }), "Bryonia Alb.");
});

test("2. Never outputs repertory codes (Nux-V., Carb-V.) or 1-letter 2nd word (Nux V., Carbo V.)", () => {
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Nux Vomica", manualAbbreviation: "Nux-v." }),
    "Nux Vom."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Carbo Vegetabilis", manualAbbreviation: "Carb-v." }),
    "Carbo Veg."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Nux Vomica", manualAbbreviation: "Nux V." }),
    "Nux Vom."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Carbo Vegetabilis", manualAbbreviation: "Carbo V." }),
    "Carbo Veg."
  );
});

test("3. Longer first words, 3-word names, single-word names, and tight widths", () => {
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Natrum Muriaticum", maxWidthPx: 22, fontSizePx: 4 }),
    "Nat. Mur."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Calcarea Carbonica", maxWidthPx: 22, fontSizePx: 4 }),
    "Calc. Car."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Lycopodium Clavatum" }),
    "Lyc. Clav."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Hepar Sulphuris Calcareum", maxWidthPx: 42, fontSizePx: 4 }),
    "Hepar Sulph. Calc."
  );
  assert.equal(
    formatBottleMedicineLabel({ medicineName: "Sulphur" }),
    "Sulphur"
  );
});

test("4. Punctuation places '.' immediately after abbreviated word, never before", () => {
  assert.equal(normalizeAbbreviationPunctuation("NUX .VOM"), "Nux Vom.");
  assert.equal(normalizeAbbreviationPunctuation(".NUX VOM"), "Nux. Vom");
  assert.equal(normalizeAbbreviationPunctuation("CARBO .VEG"), "Carbo Veg.");

  for (const name of ["Nux Vomica", "Carbo Vegetabilis", "Natrum Muriaticum", "Calcarea Carbonica"]) {
    const out = formatBottleMedicineLabel({ medicineName: name });
    assert.equal(/(^|\s)\./.test(out), false, `Stray leading dot in "${out}"`);
    assert.equal(out.includes("-"), false, `Unexpected hyphen in "${out}"`);
  }
});

test("5. Valid non-hyphenated manual bottle abbreviation with >=3-letter 2nd word is respected", () => {
  assert.equal(
    formatBottleMedicineLabel({
      medicineName: "Arsenicum Album",
      manualAbbreviation: "Ars. Alb.",
    }),
    "Ars. Alb."
  );
});

test("6. Bottle SVG textPath curvature, tight potency spacing, RxHeaderMark, Lora serif, and 150% zoom", () => {
  const bottleSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/prescription-templates/medicine-bottle.tsx"),
    "utf8"
  );
  assert.ok(bottleSrc.includes("<textPath"));
  assert.ok(bottleSrc.includes("useId()"));
  assert.ok(bottleSrc.includes("-mt-[1px]"));

  const rendererSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/prescription-templates/prescription-renderer.tsx"),
    "utf8"
  );
  assert.ok(rendererSrc.includes("RxHeaderMark"));
  assert.ok(rendererSrc.includes("font-clinical-serif"));

  assert.equal(MAX_PREVIEW_ZOOM, 1.5);
  assert.equal(stepZoomScale(1.25, "in"), 1.5);
});

console.log(`\nAll ${passed} Rx Typography & Bottle Label tests passed!`);
