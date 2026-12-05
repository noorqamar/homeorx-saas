import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  filterMedicineCatalog,
  type MedicineCatalogItem,
} from "../src/lib/medicine-search";
import {
  A4_ASPECT_RATIO,
  A4_HEIGHT_MM,
  A4_HEIGHT_PX,
  A4_WIDTH_MM,
  A4_WIDTH_PX,
  MAX_PREVIEW_ZOOM,
  MIN_PREVIEW_ZOOM,
  computeA4FitScale,
  computeA4WidthScale,
  computeScrollTopAfterZoom,
  isA4ContentOverflowing,
  stepZoomScale,
} from "../src/lib/a4-preview";

const sampleCatalog: MedicineCatalogItem[] = [
  {
    id: "med-1",
    name: "Arnica Montana",
    abbreviation: "Arn",
    commonName: "Leopard's Bane",
    latinName: "Arnica montana",
    category: "Plant",
  },
  {
    id: "med-2",
    name: "Belladonna",
    abbreviation: "Bell",
    commonName: "Deadly Nightshade",
    latinName: "Atropa belladonna",
    category: "Plant",
  },
  {
    id: "med-3",
    name: "Natrum Muriaticum",
    abbreviation: "Nat-m",
    commonName: "Common Salt",
    latinName: "Natrum muriaticum",
    category: "Mineral",
  },
  {
    id: "med-4",
    name: "Nux Vomica",
    abbreviation: "Nux-v",
    commonName: "Poison Nut",
    latinName: "Strychnos nux-vomica",
    category: "Plant",
  },
  {
    id: "med-5",
    name: "Ignatia Amara",
    abbreviation: "Ign",
    commonName: "St. Ignatius Bean",
    latinName: "Strychnos ignatii",
    category: "Plant",
  },
  {
    id: "med-6",
    name: "Sulphur",
    abbreviation: "Sulph",
    commonName: "Brimstone",
    latinName: "Sulphur",
    category: "Mineral",
  },
];

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log("Running Autocomplete & True A4 Preview Tests...\n");

test("1. Empty and whitespace queries return [] immediately", () => {
  assert.deepEqual(filterMedicineCatalog(sampleCatalog, ""), []);
  assert.deepEqual(filterMedicineCatalog(sampleCatalog, "   "), []);
});

test("2. First-character search ('n') returns prefix matches immediately", () => {
  const results = filterMedicineCatalog(sampleCatalog, "n");
  assert.ok(results.length >= 2);
  assert.equal(results[0].name, "Natrum Muriaticum");
  assert.equal(results[1].name, "Nux Vomica");
});

test("3. Second/third-character prefix ('nu', 'nux') narrows & prioritizes Nux Vomica", () => {
  const nu = filterMedicineCatalog(sampleCatalog, "nu");
  assert.equal(nu[0].name, "Nux Vomica");

  const nux = filterMedicineCatalog(sampleCatalog, "nux");
  assert.equal(nux.length, 1);
  assert.equal(nux[0].name, "Nux Vomica");
});

test("4. Case-insensitive & partial substring matching across fields", () => {
  assert.equal(filterMedicineCatalog(sampleCatalog, "NUX")[0].name, "Nux Vomica");
  assert.equal(filterMedicineCatalog(sampleCatalog, "vom")[0].name, "Nux Vomica");
  assert.equal(filterMedicineCatalog(sampleCatalog, "brimstone")[0].name, "Sulphur");
  assert.equal(filterMedicineCatalog(sampleCatalog, "atropa")[0].name, "Belladonna");
});

test("5. Deduplicates duplicate medicine IDs", () => {
  const withDupes = [...sampleCatalog, { ...sampleCatalog[3] }];
  const results = filterMedicineCatalog(withDupes, "nux");
  assert.equal(results.length, 1);
});

test("6. 784-item catalog filters synchronously in < 10ms", () => {
  const largeCatalog: MedicineCatalogItem[] = Array.from({ length: 784 }, (_, i) => ({
    id: `m-${i}`,
    name: i === 500 ? "Nux Vomica" : `Remedy ${i}`,
    abbreviation: i === 500 ? "Nux-v" : `Rem-${i}`,
    commonName: `Common ${i}`,
    latinName: `Latin ${i}`,
    category: "Plant",
  }));

  const t0 = performance.now();
  const res = filterMedicineCatalog(largeCatalog, "n");
  const elapsed = performance.now() - t0;
  assert.ok(res.some((r) => r.name === "Nux Vomica"));
  assert.ok(elapsed < 10, `Expected <10ms, got ${elapsed.toFixed(2)}ms`);
});

test("7. Dropdown dismissal & cleanup wiring exists in PrescriptionFormClient", () => {
  const formPath = path.join(
    process.cwd(),
    "src/app/(dashboard)/prescriptions/new/prescription-form-client.tsx"
  );
  const src = fs.readFileSync(formPath, "utf8");
  assert.ok(src.includes('document.addEventListener("pointerdown", handleOutsidePointerDown)'));
  assert.ok(src.includes('document.removeEventListener("pointerdown", handleOutsidePointerDown)'));
  assert.ok(src.includes('e.key === "Escape"'));
  assert.ok(src.includes('e.key === "Tab"'));
  assert.ok(src.includes("medicineSearchSeqRef"));
  assert.ok(src.includes("A4PreviewStage"));
});

test("8. True A4 geometry constants match 210mm x 297mm portrait", () => {
  assert.equal(A4_WIDTH_MM, 210);
  assert.equal(A4_HEIGHT_MM, 297);
  assert.ok(Math.abs(A4_ASPECT_RATIO - 210 / 297) < 1e-6);
  assert.ok(Math.abs(A4_WIDTH_PX / A4_HEIGHT_PX - 210 / 297) < 0.002);
});

test("9. Fit-to-screen scaling fits 100% of A4 page on 1920x1080, 1366x768, 1440x900, and 768x1024", () => {
  const viewports = [
    { name: "1920x1080", width: 1120, height: 920 },
    { name: "1366x768", width: 1080, height: 640 },
    { name: "1440x900", width: 1100, height: 760 },
    { name: "768x1024 tablet", width: 720, height: 860 },
  ];

  for (const vp of viewports) {
    const fit = computeA4FitScale({
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      paddingX: 24,
      paddingY: 24,
      maxScale: 1,
    });
    assert.ok(fit.scale > 0 && fit.scale <= 1, `${vp.name} invalid scale ${fit.scale}`);
    assert.ok(
      fit.scaledWidth <= vp.width - 24 + 1,
      `${vp.name} width ${fit.scaledWidth} exceeds ${vp.width - 24}`
    );
    assert.ok(
      fit.scaledHeight <= vp.height - 24 + 1,
      `${vp.name} height ${fit.scaledHeight} exceeds ${vp.height - 24}`
    );
  }
});

test("10. Overflow detection flags content exceeding 297mm height", () => {
  assert.equal(isA4ContentOverflowing(A4_HEIGHT_PX), false);
  assert.equal(isA4ContentOverflowing(A4_HEIGHT_PX + 2), false);
  assert.equal(isA4ContentOverflowing(A4_HEIGHT_PX + 25), true);
});

test("11. Default width-based zoom yields readable 85%-100% on desktop/laptop and >=65% on tablet", () => {
  const desktop1920 = computeA4WidthScale({ viewportWidth: 1120 });
  assert.ok(desktop1920.zoomPercent >= 85 && desktop1920.zoomPercent <= 100);

  const laptop1440 = computeA4WidthScale({ viewportWidth: 1080 });
  assert.ok(laptop1440.zoomPercent >= 85 && laptop1440.zoomPercent <= 100);

  const laptop1366 = computeA4WidthScale({ viewportWidth: 960 });
  assert.ok(laptop1366.zoomPercent >= 85 && laptop1366.zoomPercent <= 100);

  const tablet768 = computeA4WidthScale({ viewportWidth: 720 });
  assert.ok(tablet768.zoomPercent >= 85 && tablet768.zoomPercent <= 100);

  const narrowMobile = computeA4WidthScale({ viewportWidth: 380 });
  assert.equal(narrowMobile.scale, MIN_PREVIEW_ZOOM);
});

test("12. Zoom step controls & scroll position preservation behave cleanly", () => {
  assert.equal(stepZoomScale(0.85, "in"), 1.0);
  assert.equal(stepZoomScale(1.0, "in"), 1.1);
  assert.equal(stepZoomScale(MAX_PREVIEW_ZOOM, "in"), MAX_PREVIEW_ZOOM);
  assert.equal(stepZoomScale(1.0, "out"), 0.85);
  assert.equal(stepZoomScale(MIN_PREVIEW_ZOOM, "out"), MIN_PREVIEW_ZOOM);

  assert.equal(computeScrollTopAfterZoom(200, 0.85, 1.0), 235);
  assert.equal(computeScrollTopAfterZoom(0, 0.85, 1.25), 0);
});

test("13. Mobile fit-to-width scales A4 cleanly across 320px-1366px without horizontal clipping", () => {
  const mobileWidths = [320, 360, 375, 390, 414];
  for (const w of mobileWidths) {
    const res = computeA4WidthScale({
      viewportWidth: w,
      paddingX: 24,
      fitMobileViewport: true,
    });
    assert.ok(
      res.scaledWidth <= w,
      `Expected scaledWidth (${res.scaledWidth}) <= ${w} on mobile`
    );
    assert.ok(res.scale >= 0.32 && res.scale < 0.65);
  }

  const tablet = computeA4WidthScale({ viewportWidth: 768, fitMobileViewport: true });
  assert.ok(tablet.scaledWidth <= 768);
  assert.ok(tablet.zoomPercent >= 85 && tablet.zoomPercent <= 100);

  const desktop = computeA4WidthScale({ viewportWidth: 1366, fitMobileViewport: true });
  assert.equal(desktop.zoomPercent, 100);

  assert.equal(stepZoomScale(0.45, "out", 0.35), 0.35);
  assert.equal(stepZoomScale(0.35, "out", 0.35), 0.35);
});

console.log(`\nAll ${passed} tests passed!`);
