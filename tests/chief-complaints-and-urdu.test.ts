/**
 * HomeoRX Dynamic Chief Complaints & Urdu RTL Typography Verification Suite
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startEphemeralPostgres } from "./helpers/pg-test-server";
import {
  CHIEF_COMPLAINT_CATEGORIES,
  INITIAL_CHIEF_COMPLAINTS,
} from "../src/data/chief-complaints-library";
import {
  filterChiefComplaints,
  parseChiefComplaintLines,
  serializeChiefComplaintLines,
  type ChiefComplaintOption,
} from "../src/lib/complaint-search";
import { containsUrdu, getTextDirection } from "../src/lib/urdu-text";

(process.env as Record<string, string | undefined>).NODE_ENV = "test";
process.env.HOMEORX_TEST_HARNESS = "1";
process.env.AUTH_SECRET = "test-suite-cryptographic-auth-secret-key-at-least-64-characters-long";
process.env.SESSION_SECRET = process.env.AUTH_SECRET;
process.env.NEXT_PUBLIC_APP_URL = "https://clinic.noorulqamar.com";

async function main() {
  const pgServer = await startEphemeralPostgres();
  process.env.DATABASE_URL = pgServer.databaseUrl;
  process.env.DIRECT_URL = pgServer.databaseUrl;

  const { db } = await import("../src/lib/db");
  const { signSessionToken, __setTestSessionToken } = await import("../src/lib/auth");
  const { seedChiefComplaintsLibrary } = await import("../src/lib/chief-complaints-seed");
  const {
    getChiefComplaintOptions,
    createChiefComplaint,
    updateChiefComplaint,
    toggleChiefComplaintActive,
  } = await import("../src/app/actions/chief-complaints");
  const { createPrescription, getPrescriptionById } = await import(
    "../src/app/actions/prescriptions"
  );

  let passed = 0;
  async function test(name: string, fn: () => Promise<void> | void) {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  }

  try {
    console.log("Running Chief Complaints & Urdu RTL Tests...\n");

    const tenantA = await db.tenant.create({
      data: { id: "cc-tenant-a", name: "Clinic A", accountStatus: "active" },
    });
    const doctorA = await db.doctor.create({
      data: {
        id: "cc-doc-a",
        tenantId: tenantA.id,
        name: "Dr. A",
        email: "ccdoca@example.com",
        emailVerified: true,
        role: "DOCTOR",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });
    const patientA = await db.patient.create({
      data: {
        id: "cc-pat-a",
        tenantId: tenantA.id,
        ownerDoctorId: doctorA.id,
        patientNumber: "PAT-2026-0101",
        name: "Patient CC",
        gender: "Female",
        age: 28,
      },
    });

    const tenantB = await db.tenant.create({
      data: { id: "cc-tenant-b", name: "Clinic B", accountStatus: "active" },
    });
    const doctorB = await db.doctor.create({
      data: {
        id: "cc-doc-b",
        tenantId: tenantB.id,
        name: "Dr. B",
        email: "ccdocb@example.com",
        emailVerified: true,
        role: "DOCTOR",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });

    const now = Date.now();
    const tokenA = signSessionToken({
      doctorId: doctorA.id,
      tenantId: tenantA.id,
      email: doctorA.email,
      name: doctorA.name,
      role: "DOCTOR",
      tokenVersion: 1,
      iat: now,
      exp: now + 3600_000,
    });
    const tokenB = signSessionToken({
      doctorId: doctorB.id,
      tenantId: tenantB.id,
      email: doctorB.email,
      name: doctorB.name,
      role: "DOCTOR",
      tokenVersion: 1,
      iat: now,
      exp: now + 3600_000,
    });

    await test("1. Idempotent seeding populates all 22 categories of Chief Complaints", async () => {
      const count1 = await seedChiefComplaintsLibrary(db);
      const count2 = await seedChiefComplaintsLibrary(db);
      assert.equal(count1, INITIAL_CHIEF_COMPLAINTS.length);
      assert.equal(count2, count1);
      assert.equal(CHIEF_COMPLAINT_CATEGORIES.length, 22);
      assert.equal(await db.chiefComplaint.count(), INITIAL_CHIEF_COMPLAINTS.length);
    });

    __setTestSessionToken(tokenA);
    let catalogA: ChiefComplaintOption[] = [];

    await test("2. Instant 1-char, 2-char, 3-char, synonym, and Urdu search ('v', 'vo', 'vom', 'emesis', 'بخار')", async () => {
      catalogA = await getChiefComplaintOptions();

      assert.deepEqual(filterChiefComplaints(catalogA, ""), []);
      assert.deepEqual(filterChiefComplaints(catalogA, "   "), []);

      const v = filterChiefComplaints(catalogA, "v");
      assert.ok(v.some((c) => c.name === "Vomiting"));

      const vo = filterChiefComplaints(catalogA, "vo");
      assert.equal(vo[0].name, "Vomiting");

      const vom = filterChiefComplaints(catalogA, "vom");
      const names = vom.map((c) => c.name);
      assert.ok(names.includes("Vomiting"));
      assert.ok(names.includes("Nausea"));
      assert.ok(names.includes("Morning Vomiting"));

      const emesis = filterChiefComplaints(catalogA, "emesis");
      assert.equal(emesis[0].name, "Vomiting");

      const urduFever = filterChiefComplaints(catalogA, "بخار");
      assert.ok(urduFever.some((c) => c.name === "Fever"));
    });

    let customId = "";
    await test("3. Custom complaint creation, duplicate prevention, and tenant isolation", async () => {
      const created = await createChiefComplaint({
        name: "Post-Travel Motion Sickness",
        urduName: "سفر میں متلی",
        category: "Nausea and Vomiting",
        synonyms: "car sickness, travel vomiting",
      });
      customId = created.id;

      await assert.rejects(
        () =>
          createChiefComplaint({
            name: "post-travel motion sickness",
            category: "Nausea and Vomiting",
          }),
        /already exists/i
      );

      __setTestSessionToken(tokenB);
      const catalogB = await getChiefComplaintOptions();
      assert.equal(
        catalogB.some((c) => c.id === customId),
        false
      );
      await assert.rejects(
        () =>
          updateChiefComplaint(customId, {
            name: "Hacked",
            category: "General Symptoms",
          }),
        /Unauthorized/i
      );
      await assert.rejects(
        () => toggleChiefComplaintActive(customId, false),
        /Unauthorized/i
      );
    });

    await test("4. Multi-complaint serialization, save/reopen persistence, and Urdu advice preservation", async () => {
      __setTestSessionToken(tokenA);
      const serialized = serializeChiefComplaintLines([
        "Vomiting",
        "Nausea — worse after meals",
        "Acidity",
      ]);
      assert.deepEqual(parseChiefComplaintLines(serialized), [
        "Vomiting",
        "Nausea — worse after meals",
        "Acidity",
      ]);

      const advice = [
        "کھانے کے 30 منٹ بعد استعمال کریں۔",
        "پانی زیادہ پئیں۔",
        "Avoid cold drinks.",
      ].join("\n");

      const rx = await createPrescription({
        patientId: patientA.id,
        prescriptionDate: "2026-12-04",
        chiefComplaint: serialized,
        generalInstructions: advice,
        items: [{ medicineName: "Nux Vomica", potency: "30C", sortOrder: 1 }],
        aggravatingFactors: [],
        relievingFactors: [],
        investigations: [],
      });

      // Even if master complaint is renamed/deactivated later, saved prescription retains exact text
      await updateChiefComplaint(customId, {
        name: "Motion Sickness Renamed",
        category: "Nausea and Vomiting",
      });

      const loaded = await getPrescriptionById(rx.id);
      assert.ok(loaded);
      assert.equal(loaded.chiefComplaint, serialized);
      assert.equal(loaded.generalInstructions, advice);
    });

    await test("5. Urdu RTL direction helper & Nastaleeq font stack configuration", () => {
      assert.equal(containsUrdu("کھانے کے 30 منٹ بعد استعمال کریں۔"), true);
      assert.equal(getTextDirection("کھانے کے 30 منٹ بعد استعمال کریں۔"), "rtl");
      assert.equal(getTextDirection("🌿 تیز خوشبو سے پرہیز"), "rtl");
      assert.equal(containsUrdu("Avoid cold drinks."), false);
      assert.equal(getTextDirection("Avoid cold drinks."), "ltr");

      const cssPath = path.join(process.cwd(), "src/app/globals.css");
      const css = fs.readFileSync(cssPath, "utf8");
      assert.ok(css.includes('"Jameel Noori Nastaleeq", var(--font-urdu), "Noto Nastaliq Urdu", serif'));
      assert.ok(css.includes("direction: rtl;"));
      assert.ok(css.includes("text-align: right;"));
      assert.ok(css.includes("unicode-bidi: plaintext;"));

      const rendererPath = path.join(
        process.cwd(),
        "src/components/prescription-templates/prescription-renderer.tsx"
      );
      const rendererSrc = fs.readFileSync(rendererPath, "utf8");
      assert.ok(rendererSrc.includes("containsUrdu"));
      assert.ok(rendererSrc.includes('dir={isUrdu ? "rtl" : "ltr"}'));
    });

    await test("6. Chief Complaint dropdown is unclipped (overflow-visible), high-contrast, and viewport-aware", () => {
      const formSrc = fs.readFileSync(
        path.join(
          process.cwd(),
          "src/app/(dashboard)/prescriptions/new/prescription-form-client.tsx"
        ),
        "utf8"
      );
      assert.ok(
        formSrc.includes("border-indigo-200 shadow-md overflow-visible relative z-30"),
        "Card 1 must be overflow-visible relative z-30 so ChiefComplaintSelector dropdown is never clipped"
      );

      const selectorSrc = fs.readFileSync(
        path.join(
          process.cwd(),
          "src/components/prescriptions/chief-complaint-selector.tsx"
        ),
        "utf8"
      );
      assert.ok(selectorSrc.includes("data-testid=\"chief-complaint-dropdown\""));
      assert.ok(selectorSrc.includes("openAbove"));
      assert.ok(selectorSrc.includes("renderHighlightedText"));
      assert.ok(selectorSrc.includes("bg-white rounded-xl border border-slate-300 shadow-2xl"));
    });

    await test("7. Clear (x) button & auto-close wiring prevent stale reopen & preserve selections", () => {
      const fResults = filterChiefComplaints(catalogA, "f");
      assert.ok(fResults.some((c) => c.name === "Fever"));

      const feverResults = filterChiefComplaints(catalogA, "fever");
      assert.equal(feverResults[0].name, "Fever");

      const selectorSrc = fs.readFileSync(
        path.join(
          process.cwd(),
          "src/components/prescriptions/chief-complaint-selector.tsx"
        ),
        "utf8"
      );
      assert.ok(selectorSrc.includes("clearComplaintSearch"));
      assert.ok(selectorSrc.includes("queryRef.current"));
      assert.ok(selectorSrc.includes('data-testid="clear-complaint-search"'));
      assert.ok(selectorSrc.includes("onBlur={(e) =>"));
      assert.ok(selectorSrc.includes("onMouseDown={(e) => e.preventDefault()}"));
    });

    console.log(`\nAll ${passed} Chief Complaints & Urdu RTL tests passed!`);
  } finally {
    await db.$disconnect().catch(() => {});
    await pgServer.stop();
  }
}

main().catch((err) => {
  console.error("Test failure:", err);
  process.exit(1);
});
