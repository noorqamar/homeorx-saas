import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";

if (typeof process.loadEnvFile === "function") {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
}

function toBool(v: unknown, fallback = true): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "1" || s === "true") return true;
    if (s === "0" || s === "false") return false;
  }
  return fallback;
}

function toStr(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return String(v);
}

function toInt(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) {
    return Math.trunc(Number(v));
  }
  return fallback;
}

function toDate(v: unknown): Date {
  if (typeof v === "number") return new Date(v);
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return new Date(Number(v.trim()));
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function readTable(db: DatabaseSync, table: string): Record<string, any>[] {
  const exists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table);
  if (!exists) return [];
  return db.prepare(`SELECT * FROM "${table}"`).all() as Record<string, any>[];
}

export interface MasterRestoreReport {
  timestamp: string;
  preRestoreBackupPath: string;
  restored: Record<string, { primary: number; secondary: number; uniqueMerged: number; duplicatesSkipped: number; targetCount: number }>;
  excludedVerification: {
    Patient: number;
    Visit: number;
    Prescription: number;
    PrescriptionItem: number;
    Doctor: number;
    Tenant: number;
  };
}

/**
 * Restores ONLY verified master/reference datasets (Medicine, Potency, MedicineForm, Dose,
 * Frequency, Instruction, RepertoryRubric) from existing SQLite catalogs into PostgreSQL.
 * Strictly excludes all patients, visits, prescriptions, and legacy/demo doctors/tenants.
 */
export async function restoreMasterDataOnly(options?: { databaseUrl?: string }): Promise<MasterRestoreReport> {
  const cwd = process.cwd();
  const primaryPath = path.resolve(cwd, "prisma", "prisma", "dev.db");
  const secondaryPath = path.resolve(cwd, "prisma", "dev.db");
  const dbUrl = (options?.databaseUrl ?? process.env.DATABASE_URL ?? "").trim();

  if (!dbUrl || (!dbUrl.startsWith("postgresql://") && !dbUrl.startsWith("postgres://"))) {
    throw new Error("PostgreSQL DATABASE_URL is required.");
  }

  const pSqlite = new DatabaseSync(primaryPath, { readOnly: true });
  const sSqlite = new DatabaseSync(secondaryPath, { readOnly: true });
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

  try {
    // 1. Back up current Neon master tables before restore
    const backupDir = path.resolve(cwd, ".backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const preBackup = {
      capturedAt: new Date().toISOString(),
      Medicine: await prisma.medicine.findMany(),
      Potency: await prisma.potency.findMany(),
      MedicineForm: await prisma.medicineForm.findMany(),
      Dose: await prisma.dose.findMany(),
      Frequency: await prisma.frequency.findMany(),
      Instruction: await prisma.instruction.findMany(),
      RepertoryRubric: await prisma.repertoryRubric.findMany(),
    };
    const preRestoreBackupPath = path.join(backupDir, `neon-master-backup-${stamp}.json`);
    fs.writeFileSync(preRestoreBackupPath, JSON.stringify(preBackup, null, 2), "utf8");

    // 2. Read & deduplicate master data ONLY (primary precedence + unique additions from secondary)
    const dedupe = <T>(
      pRows: any[],
      sRows: any[],
      keyFn: (r: any) => string,
      mapFn: (r: any) => T
    ) => {
      const seen = new Set<string>();
      const out: T[] = [];
      let duplicatesSkipped = 0;
      for (const r of pRows) {
        const k = keyFn(r);
        if (seen.has(k)) {
          duplicatesSkipped++;
          continue;
        }
        seen.add(k);
        out.push(mapFn(r));
      }
      for (const r of sRows) {
        const k = keyFn(r);
        if (seen.has(k)) {
          duplicatesSkipped++;
          continue;
        }
        seen.add(k);
        out.push(mapFn(r));
      }
      return {
        primary: pRows.length,
        secondary: sRows.length,
        uniqueMerged: out.length,
        duplicatesSkipped,
        rows: out,
      };
    };

    const meds = dedupe(
      readTable(pSqlite, "Medicine"),
      readTable(sSqlite, "Medicine"),
      (r) => String(r.name).trim().toLowerCase(),
      (m) => ({
        id: m.id,
        name: String(m.name).trim(),
        latinName: toStr(m.latinName),
        commonName: toStr(m.commonName),
        synonyms: toStr(m.synonyms),
        abbreviation: toStr(m.abbreviation),
        category: toStr(m.category),
        description: toStr(m.description),
        active: toBool(m.active, true),
        createdAt: toDate(m.createdAt),
      })
    );

    const potencies = dedupe(
      readTable(pSqlite, "Potency"),
      readTable(sSqlite, "Potency"),
      (r) => String(r.name).trim().toLowerCase(),
      (r) => ({
        id: r.id,
        name: String(r.name).trim(),
        system: toStr(r.system),
        sortOrder: toInt(r.sortOrder, 0),
        active: toBool(r.active, true),
      })
    );

    const forms = dedupe(
      readTable(pSqlite, "MedicineForm"),
      readTable(sSqlite, "MedicineForm"),
      (r) => String(r.name).trim().toLowerCase(),
      (r) => ({ id: r.id, name: String(r.name).trim(), active: toBool(r.active, true) })
    );

    const doses = dedupe(
      readTable(pSqlite, "Dose"),
      readTable(sSqlite, "Dose"),
      (r) => String(r.name).trim().toLowerCase(),
      (r) => ({ id: r.id, name: String(r.name).trim(), active: toBool(r.active, true) })
    );

    const frequencies = dedupe(
      readTable(pSqlite, "Frequency"),
      readTable(sSqlite, "Frequency"),
      (r) => String(r.name).trim().toLowerCase(),
      (r) => ({ id: r.id, name: String(r.name).trim(), active: toBool(r.active, true) })
    );

    const instructions = dedupe(
      readTable(pSqlite, "Instruction"),
      readTable(sSqlite, "Instruction"),
      (r) => String(r.name).trim().toLowerCase(),
      (r) => ({ id: r.id, name: String(r.name).trim(), active: toBool(r.active, true) })
    );

    const rubrics = dedupe(
      readTable(pSqlite, "RepertoryRubric"),
      readTable(sSqlite, "RepertoryRubric"),
      (r) => `${String(r.section).toLowerCase()}::${String(r.rubric).toLowerCase()}`,
      (r) => ({
        id: r.id,
        section: r.section,
        rubric: r.rubric,
        parentId: toStr(r.parentId),
        source: toStr(r.source),
        relatedMedicines: toStr(r.relatedMedicines),
        active: toBool(r.active, true),
      })
    );

    // 3. Idempotent ACID transactional master-data restore
    await prisma.$transaction(
      async (tx) => {
        if (meds.rows.length) await tx.medicine.createMany({ data: meds.rows, skipDuplicates: true });
        if (potencies.rows.length) await tx.potency.createMany({ data: potencies.rows, skipDuplicates: true });
        if (forms.rows.length) await tx.medicineForm.createMany({ data: forms.rows, skipDuplicates: true });
        if (doses.rows.length) await tx.dose.createMany({ data: doses.rows, skipDuplicates: true });
        if (frequencies.rows.length) await tx.frequency.createMany({ data: frequencies.rows, skipDuplicates: true });
        if (instructions.rows.length) await tx.instruction.createMany({ data: instructions.rows, skipDuplicates: true });
        if (rubrics.rows.length) await tx.repertoryRubric.createMany({ data: rubrics.rows, skipDuplicates: true });
      },
      { maxWait: 30000, timeout: 120000 }
    );

    const report: MasterRestoreReport = {
      timestamp: new Date().toISOString(),
      preRestoreBackupPath,
      restored: {
        Medicine: { ...meds, targetCount: await prisma.medicine.count() },
        Potency: { ...potencies, targetCount: await prisma.potency.count() },
        MedicineForm: { ...forms, targetCount: await prisma.medicineForm.count() },
        Dose: { ...doses, targetCount: await prisma.dose.count() },
        Frequency: { ...frequencies, targetCount: await prisma.frequency.count() },
        Instruction: { ...instructions, targetCount: await prisma.instruction.count() },
        RepertoryRubric: { ...rubrics, targetCount: await prisma.repertoryRubric.count() },
      },
      excludedVerification: {
        Patient: await prisma.patient.count(),
        Visit: await prisma.visit.count(),
        Prescription: await prisma.prescription.count(),
        PrescriptionItem: await prisma.prescriptionItem.count(),
        Doctor: await prisma.doctor.count(),
        Tenant: await prisma.tenant.count(),
      },
    };

    return report;
  } finally {
    pSqlite.close();
    sSqlite.close();
    await prisma.$disconnect();
  }
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith("restore-master-data.ts");

if (isMain) {
  restoreMasterDataOnly()
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
    })
    .catch((err) => {
      console.error("Master restore failed:", err?.message || err);
      process.exit(1);
    });
}
