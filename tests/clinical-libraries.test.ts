/**
 * HomeoRX Dynamic Clinical Factors & Investigation Selection System Test Suite
 * Runs against isolated ephemeral PostgreSQL (PGlite + Prisma Migrations).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startEphemeralPostgres } from "./helpers/pg-test-server";
import {
  INITIAL_AGGRAVATING_FACTORS,
  INITIAL_INVESTIGATIONS,
  INITIAL_RELIEVING_FACTORS,
} from "../src/data/clinical-master-libraries";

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
  const { seedClinicalMasterLibraries } = await import("../src/lib/clinical-library-seed");
  const {
    getClinicalLibraryOptions,
    createClinicalLibraryItem,
    updateClinicalLibraryItem,
    toggleClinicalLibraryItemActive,
  } = await import("../src/app/actions/clinical-libraries");
  const {
    createPrescription,
    getPrescriptionById,
    updatePrescription,
  } = await import("../src/app/actions/prescriptions");

  let passed = 0;
  async function test(name: string, fn: () => Promise<void> | void) {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  }

  try {
    // Seed Tenant A, Doctor A, Patient A, Tenant B, Doctor B
    const tenantA = await db.tenant.create({
      data: { id: "tenant-a", name: "Clinic A", accountStatus: "active" },
    });
    const doctorA = await db.doctor.create({
      data: {
        id: "doc-a",
        tenantId: tenantA.id,
        name: "Dr. A",
        email: "doca@example.com",
        emailVerified: true,
        role: "DOCTOR",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });
    const patientA = await db.patient.create({
      data: {
        id: "pat-a",
        tenantId: tenantA.id,
        ownerDoctorId: doctorA.id,
        patientNumber: "PAT-2026-0001",
        name: "Patient A",
        gender: "Male",
        age: 35,
      },
    });

    const tenantB = await db.tenant.create({
      data: { id: "tenant-b", name: "Clinic B", accountStatus: "active" },
    });
    const doctorB = await db.doctor.create({
      data: {
        id: "doc-b",
        tenantId: tenantB.id,
        name: "Dr. B",
        email: "docb@example.com",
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

    console.log("Running Clinical Libraries & Dynamic Prescription Tests...\n");

    await test("1. Idempotent seeding populates all three clinical libraries with zero duplicates", async () => {
      const first = await seedClinicalMasterLibraries(db);
      const second = await seedClinicalMasterLibraries(db);

      assert.equal(first.aggravatingFactors, INITIAL_AGGRAVATING_FACTORS.length);
      assert.equal(first.relievingFactors, INITIAL_RELIEVING_FACTORS.length);
      assert.equal(first.investigations, INITIAL_INVESTIGATIONS.length);
      assert.deepEqual(first, second);

      assert.equal(await db.aggravatingFactor.count(), INITIAL_AGGRAVATING_FACTORS.length);
      assert.equal(await db.relievingFactor.count(), INITIAL_RELIEVING_FACTORS.length);
      assert.equal(await db.investigation.count(), INITIAL_INVESTIGATIONS.length);
    });

    __setTestSessionToken(tokenA);

    let customAggId = "";
    await test("2. Doctor A can create custom clinical library items and duplicates are rejected", async () => {
      const created = await createClinicalLibraryItem("aggravating", {
        name: "Monsoon Humidity",
        category: "Temperature and Weather",
      });
      customAggId = created.id;
      assert.equal(created.tenantId, tenantA.id);

      await assert.rejects(
        () =>
          createClinicalLibraryItem("aggravating", {
            name: "monsoon humidity",
            category: "Temperature and Weather",
          }),
        /already exists/i
      );

      await assert.rejects(
        () =>
          createClinicalLibraryItem("aggravating", {
            name: "Cold air",
            category: "Temperature and Weather",
          }),
        /already exists/i
      );
    });

    await test("3. Tenant isolation: Doctor B cannot see or edit Doctor A's custom library items", async () => {
      __setTestSessionToken(tokenB);
      const optsB = await getClinicalLibraryOptions();
      assert.equal(
        optsB.aggravatingFactors.some((f) => f.id === customAggId),
        false
      );

      await assert.rejects(
        () =>
          updateClinicalLibraryItem("aggravating", customAggId, {
            name: "Hacked",
            category: "Other Modalities",
          }),
        /Unauthorized/i
      );

      await assert.rejects(
        () => toggleClinicalLibraryItemActive("aggravating", customAggId, false),
        /Unauthorized/i
      );
    });

    let savedRxId = "";
    await test("4. Prescription saves selected factors, custom entries, and investigations with notes", async () => {
      __setTestSessionToken(tokenA);
      const optsA = await getClinicalLibraryOptions();
      const coldAir = optsA.aggravatingFactors.find((f) => f.name === "Cold air")!;
      const freshAir = optsA.relievingFactors.find((f) => f.name === "Fresh open air")!;
      const cbc = optsA.investigations.find((i) => i.name === "CBC")!;

      const rx = await createPrescription({
        patientId: patientA.id,
        prescriptionDate: "2026-12-04",
        chiefComplaint: "Seasonal cough",
        items: [
          {
            medicineName: "Bryonia Alba",
            potency: "30C",
            sortOrder: 1,
          },
        ],
        aggravatingFactors: [
          { factorId: coldAir.id, name: coldAir.name, category: coldAir.category, isCustom: false },
          { factorId: customAggId, name: "Monsoon Humidity", category: "Temperature and Weather", isCustom: false },
          { factorId: null, name: "AC Draft", category: "Custom", isCustom: true },
        ],
        relievingFactors: [
          { factorId: freshAir.id, name: freshAir.name, category: freshAir.category, isCustom: false },
        ],
        investigations: [
          {
            investigationId: cbc.id,
            name: cbc.name,
            category: cbc.category,
            notes: "Morning fasting sample preferred",
            isCustom: false,
          },
        ],
      });

      savedRxId = rx.id;
      const loaded = await getPrescriptionById(rx.id);
      assert.ok(loaded);
      assert.equal(loaded.aggravatingFactors.length, 3);
      assert.equal(loaded.relievingFactors.length, 1);
      assert.equal(loaded.investigations.length, 1);
      assert.equal(loaded.investigations[0].notes, "Morning fasting sample preferred");
    });

    await test("5. Master library edit/deactivation preserves historical prescription snapshot", async () => {
      __setTestSessionToken(tokenA);
      await updateClinicalLibraryItem("aggravating", customAggId, {
        name: "Coastal Humidity Renamed",
        category: "Temperature and Weather",
      });
      await toggleClinicalLibraryItemActive("aggravating", customAggId, false);

      const loaded = await getPrescriptionById(savedRxId);
      assert.ok(loaded);
      assert.ok(loaded.aggravatingFactors.some((f) => f.name === "Monsoon Humidity"));
      assert.equal(
        loaded.aggravatingFactors.some((f) => f.name === "Coastal Humidity Renamed"),
        false
      );
    });

    await test("6. Clearing all selections persists empty arrays cleanly", async () => {
      __setTestSessionToken(tokenA);
      await updatePrescription(savedRxId, {
        patientId: patientA.id,
        prescriptionDate: "2026-12-04",
        chiefComplaint: "Seasonal cough",
        items: [{ medicineName: "Bryonia Alba", potency: "30C", sortOrder: 1 }],
        aggravatingFactors: [],
        relievingFactors: [],
        investigations: [],
      });

      const loaded = await getPrescriptionById(savedRxId);
      assert.ok(loaded);
      assert.equal(loaded.aggravatingFactors.length, 0);
      assert.equal(loaded.relievingFactors.length, 0);
      assert.equal(loaded.investigations.length, 0);
    });

    await test("7. Dynamic PrescriptionRenderer removes all hardcoded examples & hides empty sections", () => {
      const rendererPath = path.join(
        process.cwd(),
        "src/components/prescription-templates/prescription-renderer.tsx"
      );
      const src = fs.readFileSync(rendererPath, "utf8");
      assert.equal(src.includes("Riding motorcycle / travel vibration"), false);
      assert.equal(src.includes("Walking in fresh open air"), false);
      assert.equal(src.includes("X-Ray Cervical Spine"), false);
      assert.ok(src.includes("aggravatingFactors.length > 0"));
      assert.ok(src.includes("relievingFactors.length > 0"));
      assert.ok(src.includes("investigations.length > 0"));
    });

    console.log(`\nAll ${passed} clinical library tests passed!`);
  } finally {
    await db.$disconnect().catch(() => {});
    await pgServer.stop();
  }
}

main().catch((err) => {
  console.error("Test failure:", err);
  process.exit(1);
});
