import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";

if (typeof process.loadEnvFile === "function") {
  try {
    if (fs.existsSync(path.resolve(process.cwd(), ".env"))) {
      process.loadEnvFile();
    }
  } catch {
    // Env file optional when environment variables are injected directly
  }
}

export interface MigrationOptions {
  primaryDbPath?: string;
  secondaryDbPath?: string;
  backupDir?: string;
  databaseUrl?: string;
  reportPath?: string;
  skipBackup?: boolean;
  dryRun?: boolean;
}

export interface TableReconciliation {
  table: string;
  primarySourceCount: number;
  secondarySourceCount: number;
  insertedOrUpserted: number;
  duplicatesSkipped: number;
  collisionsResolved: number;
  targetPostgreSQLCount: number;
}

export interface ReconciliationReport {
  timestamp: string;
  primaryDbPath: string;
  secondaryDbPath: string;
  backups: string[];
  dryRun: boolean;
  superAdminAccount: {
    email: string;
    role: string;
    accountStatus: string;
    active: boolean;
    firebaseUid: string | null;
  } | null;
  disabledLegacyAccounts: Array<{
    email: string;
    active: boolean;
    status: string;
    accountStatus: string;
  }>;
  patientCollisions: Array<{
    sourceDb: string;
    patientId: string;
    name: string;
    tenantId: string;
    originalNumber: string;
    assignedNumber: string;
  }>;
  prescriptionCollisions: Array<{
    sourceDb: string;
    prescriptionId: string;
    tenantId: string;
    originalNumber: string;
    assignedNumber: string;
  }>;
  tables: TableReconciliation[];
  fkIntegrityOk: boolean;
  warnings: string[];
}

function toBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "1" || s === "true") return true;
    if (s === "0" || s === "false") return false;
  }
  return fallback;
}

function toDate(v: unknown): Date | null {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  if (typeof v === "number") {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (/^\d+$/.test(trimmed)) {
      const d = new Date(Number(trimmed));
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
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

function readTableRows(db: DatabaseSync | null, table: string): Record<string, any>[] {
  if (!db) return [];
  const exists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
    .get(table);
  if (!exists) return [];
  return db.prepare(`SELECT * FROM "${table}"`).all() as Record<string, any>[];
}

function formatNextPatientNumber(existing: Set<string>): string {
  let maxSeq = 0;
  for (const num of existing) {
    const match = /(\d+)$/.exec(num);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  let candidate = "";
  do {
    maxSeq += 1;
    candidate = `PAT-2026-${String(maxSeq).padStart(4, "0")}`;
  } while (existing.has(candidate));
  existing.add(candidate);
  return candidate;
}

function formatNextPrescriptionNumber(existing: Set<string>): string {
  let maxSeq = 0;
  for (const num of existing) {
    const match = /(\d+)$/.exec(num);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  let candidate = "";
  do {
    maxSeq += 1;
    candidate = `RX-2026-${String(maxSeq).padStart(6, "0")}`;
  } while (existing.has(candidate));
  existing.add(candidate);
  return candidate;
}

const LEGACY_DISABLED_EMAILS = new Set([
  "dr.demo@homeorx.health",
  "admin@homeorx.health",
]);

export async function runSqliteToPostgresMigration(
  options: MigrationOptions = {}
): Promise<ReconciliationReport> {
  const cwd = process.cwd();
  const primaryDbPath = path.resolve(
    cwd,
    options.primaryDbPath ?? path.join("prisma", "prisma", "dev.db")
  );
  const secondaryDbPath = path.resolve(
    cwd,
    options.secondaryDbPath ?? path.join("prisma", "dev.db")
  );
  const backupDir = path.resolve(cwd, options.backupDir ?? ".backups");
  const databaseUrl = (options.databaseUrl ?? process.env.DATABASE_URL ?? "").trim();
  const dryRun = Boolean(options.dryRun);

  if (!databaseUrl && !dryRun) {
    throw new Error(
      "DATABASE_URL is required and must point to a PostgreSQL instance."
    );
  }
  if (
    !dryRun &&
    !databaseUrl.startsWith("postgresql://") &&
    !databaseUrl.startsWith("postgres://")
  ) {
    throw new Error(
      `Invalid DATABASE_URL protocol for PostgreSQL migration: ${databaseUrl.split("://")[0]}://`
    );
  }

  const backups: string[] = [];
  const warnings: string[] = [];

  if (!options.skipBackup) {
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    for (const [label, srcPath] of [
      ["primary", primaryDbPath],
      ["secondary", secondaryDbPath],
    ] as const) {
      if (fs.existsSync(srcPath)) {
        const dest = path.join(backupDir, `${label}_dev.db.${stamp}.bak`);
        fs.copyFileSync(srcPath, dest);
        backups.push(dest);
      } else {
        warnings.push(`Source SQLite database missing (${label}): ${srcPath}`);
      }
    }
  }

  const primarySqlite = fs.existsSync(primaryDbPath)
    ? new DatabaseSync(primaryDbPath, { readOnly: true })
    : null;
  const secondarySqlite = fs.existsSync(secondaryDbPath)
    ? new DatabaseSync(secondaryDbPath, { readOnly: true })
    : null;

  if (!primarySqlite && !secondarySqlite) {
    throw new Error("Neither primary nor secondary SQLite database was found.");
  }

  const prisma = new PrismaClient({
    ...(databaseUrl ? { datasources: { db: { url: databaseUrl } } } : {}),
  });

  const stats: Record<string, TableReconciliation> = {};
  const initStat = (
    table: string,
    primaryRows: any[],
    secondaryRows: any[]
  ): TableReconciliation => {
    const rec: TableReconciliation = {
      table,
      primarySourceCount: primaryRows.length,
      secondarySourceCount: secondaryRows.length,
      insertedOrUpserted: 0,
      duplicatesSkipped: 0,
      collisionsResolved: 0,
      targetPostgreSQLCount: 0,
    };
    stats[table] = rec;
    return rec;
  };

  const patientCollisions: ReconciliationReport["patientCollisions"] = [];
  const prescriptionCollisions: ReconciliationReport["prescriptionCollisions"] = [];

  try {
    // Read all source tables
    const pTenants = readTableRows(primarySqlite, "Tenant");
    const sTenants = readTableRows(secondarySqlite, "Tenant");
    const pDoctors = readTableRows(primarySqlite, "Doctor");
    const sDoctors = readTableRows(secondarySqlite, "Doctor");
    const pRegReqs = readTableRows(primarySqlite, "RegistrationRequest");
    const sRegReqs = readTableRows(secondarySqlite, "RegistrationRequest");
    const pBootstrap = readTableRows(primarySqlite, "SystemBootstrap");
    const sBootstrap = readTableRows(secondarySqlite, "SystemBootstrap");
    const pAuditLogs = readTableRows(primarySqlite, "AuditLog");
    const sAuditLogs = readTableRows(secondarySqlite, "AuditLog");
    const pMeds = readTableRows(primarySqlite, "Medicine");
    const sMeds = readTableRows(secondarySqlite, "Medicine");
    const pPotencies = readTableRows(primarySqlite, "Potency");
    const sPotencies = readTableRows(secondarySqlite, "Potency");
    const pForms = readTableRows(primarySqlite, "MedicineForm");
    const sForms = readTableRows(secondarySqlite, "MedicineForm");
    const pDoses = readTableRows(primarySqlite, "Dose");
    const sDoses = readTableRows(secondarySqlite, "Dose");
    const pFreqs = readTableRows(primarySqlite, "Frequency");
    const sFreqs = readTableRows(secondarySqlite, "Frequency");
    const pInstrs = readTableRows(primarySqlite, "Instruction");
    const sInstrs = readTableRows(secondarySqlite, "Instruction");
    const pRubrics = readTableRows(primarySqlite, "RepertoryRubric");
    const sRubrics = readTableRows(secondarySqlite, "RepertoryRubric");
    const pPatients = readTableRows(primarySqlite, "Patient");
    const sPatients = readTableRows(secondarySqlite, "Patient");
    const pVisits = readTableRows(primarySqlite, "Visit");
    const sVisits = readTableRows(secondarySqlite, "Visit");
    const pRx = readTableRows(primarySqlite, "Prescription");
    const sRx = readTableRows(secondarySqlite, "Prescription");
    const pRxItems = readTableRows(primarySqlite, "PrescriptionItem");
    const sRxItems = readTableRows(secondarySqlite, "PrescriptionItem");

    const tenantStat = initStat("Tenant", pTenants, sTenants);
    const doctorStat = initStat("Doctor", pDoctors, sDoctors);
    const regStat = initStat("RegistrationRequest", pRegReqs, sRegReqs);
    const bootStat = initStat("SystemBootstrap", pBootstrap, sBootstrap);
    const auditStat = initStat("AuditLog", pAuditLogs, sAuditLogs);
    const medStat = initStat("Medicine", pMeds, sMeds);
    const potStat = initStat("Potency", pPotencies, sPotencies);
    const formStat = initStat("MedicineForm", pForms, sForms);
    const doseStat = initStat("Dose", pDoses, sDoses);
    const freqStat = initStat("Frequency", pFreqs, sFreqs);
    const instrStat = initStat("Instruction", pInstrs, sInstrs);
    const rubricStat = initStat("RepertoryRubric", pRubrics, sRubrics);
    const patientStat = initStat("Patient", pPatients, sPatients);
    const visitStat = initStat("Visit", pVisits, sVisits);
    const rxStat = initStat("Prescription", pRx, sRx);
    const rxItemStat = initStat("PrescriptionItem", pRxItems, sRxItems);

    if (dryRun) {
      return {
        timestamp: new Date().toISOString(),
        primaryDbPath,
        secondaryDbPath,
        backups,
        dryRun: true,
        superAdminAccount: null,
        disabledLegacyAccounts: [],
        patientCollisions,
        prescriptionCollisions,
        tables: Object.values(stats),
        fkIntegrityOk: true,
        warnings,
      };
    }

    // Execute all reconciliation writes inside a single ACID PostgreSQL transaction
    await prisma.$transaction(
      async (tx) => {
        // 1. Migrate Tenants (primary takes precedence; secondary adds only unseen tenant IDs)
        const seenTenantIds = new Set<string>();
        for (const [sourceLabel, rows] of [
          ["primary", pTenants],
          ["secondary", sTenants],
        ] as const) {
          for (const t of rows) {
            if (sourceLabel === "secondary" && seenTenantIds.has(t.id)) {
              tenantStat.duplicatesSkipped += 1;
              continue;
            }
            seenTenantIds.add(t.id);

            const isDemoTenant =
              t.id === "tenant-demo-001" ||
              String(t.name || "").toLowerCase().includes("demo");
            const status = isDemoTenant
              ? "suspended"
              : toStr(t.accountStatus) || "active";

            await tx.tenant.upsert({
              where: { id: t.id },
              update: {
                name: t.name,
                clinicName: toStr(t.clinicName),
                tagline: toStr(t.tagline),
                address: toStr(t.address),
                country: toStr(t.country),
                ownerUid: toStr(t.ownerUid),
                phone: toStr(t.phone),
                whatsapp: toStr(t.whatsapp),
                email: toStr(t.email),
                website: toStr(t.website),
                timings: toStr(t.timings),
                logo: toStr(t.logo),
                digitalSignature: toStr(t.digitalSignature),
                accentColor: toStr(t.accentColor) ?? "#059669",
                templatePreset: toStr(t.templatePreset) ?? "sage",
                showQrCode: toBool(t.showQrCode, true),
                currency: toStr(t.currency) ?? "PKR",
                prescriptionHeader: toStr(t.prescriptionHeader),
                prescriptionFooter: toStr(t.prescriptionFooter),
                accountStatus: status,
                accountStatusUpdatedAt: toDate(t.accountStatusUpdatedAt),
                accountStatusUpdatedBy: toStr(t.accountStatusUpdatedBy),
              },
              create: {
                id: t.id,
                name: t.name,
                clinicName: toStr(t.clinicName),
                tagline: toStr(t.tagline),
                address: toStr(t.address),
                country: toStr(t.country),
                ownerUid: toStr(t.ownerUid),
                phone: toStr(t.phone),
                whatsapp: toStr(t.whatsapp),
                email: toStr(t.email),
                website: toStr(t.website),
                timings: toStr(t.timings),
                logo: toStr(t.logo),
                digitalSignature: toStr(t.digitalSignature),
                accentColor: toStr(t.accentColor) ?? "#059669",
                templatePreset: toStr(t.templatePreset) ?? "sage",
                showQrCode: toBool(t.showQrCode, true),
                currency: toStr(t.currency) ?? "PKR",
                prescriptionHeader: toStr(t.prescriptionHeader),
                prescriptionFooter: toStr(t.prescriptionFooter),
                accountStatus: status,
                accountStatusUpdatedAt: toDate(t.accountStatusUpdatedAt),
                accountStatusUpdatedBy: toStr(t.accountStatusUpdatedBy),
                createdAt: toDate(t.createdAt) ?? new Date(),
              },
            });
            tenantStat.insertedOrUpserted += 1;
          }
        }

        // 2. Migrate Doctors (primary takes precedence; enforce suspended legacy accounts)
        const seenDoctorEmails = new Set<string>();
        const seenDoctorIds = new Set<string>();
        for (const [sourceLabel, rows] of [
          ["primary", pDoctors],
          ["secondary", sDoctors],
        ] as const) {
          for (const d of rows) {
            const emailLower = String(d.email || "").trim().toLowerCase();
            if (
              sourceLabel === "secondary" &&
              (seenDoctorIds.has(d.id) || seenDoctorEmails.has(emailLower))
            ) {
              doctorStat.duplicatesSkipped += 1;
              continue;
            }
            seenDoctorIds.add(d.id);
            seenDoctorEmails.add(emailLower);

            const isLegacyDisabled = LEGACY_DISABLED_EMAILS.has(emailLower);
            const role =
              emailLower === "ch.noorulqamar@gmail.com"
                ? "SUPER_ADMIN"
                : toStr(d.role) || "DOCTOR";
            const active = isLegacyDisabled ? false : toBool(d.active, false);
            const status = isLegacyDisabled
              ? "SUSPENDED"
              : toStr(d.status) || "PENDING";
            const accountStatus = isLegacyDisabled
              ? "suspended"
              : toStr(d.accountStatus) || "pending_approval";

            await tx.doctor.upsert({
              where: { id: d.id },
              update: {
                firebaseUid: toStr(d.firebaseUid),
                tenantId: d.tenantId,
                name: d.name,
                qualification: toStr(d.qualification),
                registrationNumber: toStr(d.registrationNumber),
                email: emailLower,
                googleEmail: toStr(d.googleEmail),
                emailVerified: toBool(d.emailVerified, false),
                passwordHash: toStr(d.passwordHash),
                phone: toStr(d.phone),
                clinicAddress: toStr(d.clinicAddress),
                country: toStr(d.country),
                avatar: toStr(d.avatar),
                role,
                status,
                accountStatus,
                accountStatusUpdatedAt: toDate(d.accountStatusUpdatedAt),
                accountStatusUpdatedBy: toStr(d.accountStatusUpdatedBy),
                demoStartedAt: toDate(d.demoStartedAt),
                demoExpiresAt: toDate(d.demoExpiresAt),
                paymentReference: toStr(d.paymentReference),
                upgradeRequestedAt: toDate(d.upgradeRequestedAt),
                rejectionReason: toStr(d.rejectionReason),
                active,
                tokenVersion: Math.max(1, toInt(d.tokenVersion, 1)),
                revokedAt: isLegacyDisabled
                  ? toDate(d.revokedAt) ?? new Date()
                  : toDate(d.revokedAt),
                lastLoginAt: toDate(d.lastLoginAt),
              },
              create: {
                id: d.id,
                firebaseUid: toStr(d.firebaseUid),
                tenantId: d.tenantId,
                name: d.name,
                qualification: toStr(d.qualification),
                registrationNumber: toStr(d.registrationNumber),
                email: emailLower,
                googleEmail: toStr(d.googleEmail),
                emailVerified: toBool(d.emailVerified, false),
                passwordHash: toStr(d.passwordHash),
                phone: toStr(d.phone),
                clinicAddress: toStr(d.clinicAddress),
                country: toStr(d.country),
                avatar: toStr(d.avatar),
                role,
                status,
                accountStatus,
                accountStatusUpdatedAt: toDate(d.accountStatusUpdatedAt),
                accountStatusUpdatedBy: toStr(d.accountStatusUpdatedBy),
                demoStartedAt: toDate(d.demoStartedAt),
                demoExpiresAt: toDate(d.demoExpiresAt),
                paymentReference: toStr(d.paymentReference),
                upgradeRequestedAt: toDate(d.upgradeRequestedAt),
                rejectionReason: toStr(d.rejectionReason),
                active,
                tokenVersion: Math.max(1, toInt(d.tokenVersion, 1)),
                revokedAt: isLegacyDisabled
                  ? toDate(d.revokedAt) ?? new Date()
                  : toDate(d.revokedAt),
                lastLoginAt: toDate(d.lastLoginAt),
                createdAt: toDate(d.createdAt) ?? new Date(),
              },
            });
            doctorStat.insertedOrUpserted += 1;
          }
        }

        // 3. Reference Catalogs (deduplicated batch insert inside transaction)
        const sourceMedIdToName = new Map<string, string>();
        for (const m of [...pMeds, ...sMeds]) {
          sourceMedIdToName.set(m.id, String(m.name).trim());
        }

        const seenMedNames = new Set<string>();
        const uniqueMedsToCreate: Array<{
          id: string;
          name: string;
          latinName: string | null;
          commonName: string | null;
          synonyms: string | null;
          abbreviation: string | null;
          category: string | null;
          description: string | null;
          active: boolean;
          createdAt: Date;
        }> = [];

        for (const [sourceLabel, rows] of [
          ["primary", pMeds],
          ["secondary", sMeds],
        ] as const) {
          for (const m of rows) {
            const cleanName = String(m.name).trim();
            const key = cleanName.toLowerCase();
            if (seenMedNames.has(key)) {
              if (sourceLabel === "secondary") medStat.duplicatesSkipped += 1;
              continue;
            }
            seenMedNames.add(key);
            uniqueMedsToCreate.push({
              id: m.id,
              name: cleanName,
              latinName: toStr(m.latinName),
              commonName: toStr(m.commonName),
              synonyms: toStr(m.synonyms),
              abbreviation: toStr(m.abbreviation),
              category: toStr(m.category),
              description: toStr(m.description),
              active: toBool(m.active, true),
              createdAt: toDate(m.createdAt) ?? new Date(),
            });
          }
        }
        if (uniqueMedsToCreate.length > 0) {
          await tx.medicine.createMany({
            data: uniqueMedsToCreate,
            skipDuplicates: true,
          });
        }
        medStat.insertedOrUpserted = uniqueMedsToCreate.length;

        const medicineNameToPgId = new Map<string, string>();
        for (const pgMed of await tx.medicine.findMany({
          select: { id: true, name: true },
        })) {
          medicineNameToPgId.set(pgMed.name.trim().toLowerCase(), pgMed.id);
        }

        const dedupeByName = <T>(
          stat: TableReconciliation,
          pRows: any[],
          sRows: any[],
          mapper: (row: any, cleanName: string) => T
        ): T[] => {
          const seen = new Set<string>();
          const out: T[] = [];
          for (const [label, rows] of [
            ["primary", pRows],
            ["secondary", sRows],
          ] as const) {
            for (const r of rows) {
              const cleanName = String(r.name).trim();
              const key = cleanName.toLowerCase();
              if (seen.has(key)) {
                if (label === "secondary") stat.duplicatesSkipped += 1;
                continue;
              }
              seen.add(key);
              out.push(mapper(r, cleanName));
            }
          }
          stat.insertedOrUpserted = out.length;
          return out;
        };

        const potData = dedupeByName(potStat, pPotencies, sPotencies, (r, name) => ({
          id: r.id,
          name,
          system: toStr(r.system),
          sortOrder: toInt(r.sortOrder, 0),
          active: toBool(r.active, true),
        }));
        if (potData.length > 0) {
          await tx.potency.createMany({ data: potData, skipDuplicates: true });
        }

        const formData = dedupeByName(formStat, pForms, sForms, (r, name) => ({
          id: r.id,
          name,
          active: toBool(r.active, true),
        }));
        if (formData.length > 0) {
          await tx.medicineForm.createMany({ data: formData, skipDuplicates: true });
        }

        const doseData = dedupeByName(doseStat, pDoses, sDoses, (r, name) => ({
          id: r.id,
          name,
          active: toBool(r.active, true),
        }));
        if (doseData.length > 0) {
          await tx.dose.createMany({ data: doseData, skipDuplicates: true });
        }

        const freqData = dedupeByName(freqStat, pFreqs, sFreqs, (r, name) => ({
          id: r.id,
          name,
          active: toBool(r.active, true),
        }));
        if (freqData.length > 0) {
          await tx.frequency.createMany({ data: freqData, skipDuplicates: true });
        }

        const instrData = dedupeByName(instrStat, pInstrs, sInstrs, (r, name) => ({
          id: r.id,
          name,
          active: toBool(r.active, true),
        }));
        if (instrData.length > 0) {
          await tx.instruction.createMany({ data: instrData, skipDuplicates: true });
        }

        const seenRubrics = new Set<string>();
        const rubricData: Array<{
          id: string;
          section: string;
          rubric: string;
          parentId: string | null;
          source: string | null;
          relatedMedicines: string | null;
          active: boolean;
        }> = [];
        for (const [label, rows] of [
          ["primary", pRubrics],
          ["secondary", sRubrics],
        ] as const) {
          for (const r of rows) {
            const key = `${String(r.section).toLowerCase()}::${String(r.rubric).toLowerCase()}`;
            if (seenRubrics.has(key)) {
              if (label === "secondary") rubricStat.duplicatesSkipped += 1;
              continue;
            }
            seenRubrics.add(key);
            rubricData.push({
              id: r.id,
              section: r.section,
              rubric: r.rubric,
              parentId: toStr(r.parentId),
              source: toStr(r.source),
              relatedMedicines: toStr(r.relatedMedicines),
              active: toBool(r.active, true),
            });
          }
        }
        if (rubricData.length > 0) {
          await tx.repertoryRubric.createMany({
            data: rubricData,
            skipDuplicates: true,
          });
        }
        rubricStat.insertedOrUpserted = rubricData.length;

    // 4. Reconcile & Migrate Patients (preserve all IDs; collision-safe patientNumber)
    const tenantPatientNumbers = new Map<string, Set<string>>();
    const existingPgPatients = await tx.patient.findMany({
      select: { id: true, tenantId: true, patientNumber: true },
    });
    const pgPatientIdToNumber = new Map<string, string>();
    for (const ep of existingPgPatients) {
      pgPatientIdToNumber.set(ep.id, ep.patientNumber);
      if (!tenantPatientNumbers.has(ep.tenantId)) {
        tenantPatientNumbers.set(ep.tenantId, new Set());
      }
      tenantPatientNumbers.get(ep.tenantId)!.add(ep.patientNumber);
    }

    const seenPatientIds = new Set<string>();
    for (const [label, rows] of [
      ["primary", pPatients],
      ["secondary", sPatients],
    ] as const) {
      for (const p of rows) {
        if (seenPatientIds.has(p.id)) {
          patientStat.duplicatesSkipped += 1;
          continue;
        }
        seenPatientIds.add(p.id);

        if (!tenantPatientNumbers.has(p.tenantId)) {
          tenantPatientNumbers.set(p.tenantId, new Set());
        }
        const usedNumbers = tenantPatientNumbers.get(p.tenantId)!;

        // Reuse existing PostgreSQL number on idempotent re-run
        let assignedNumber = pgPatientIdToNumber.get(p.id) ?? String(p.patientNumber);
        if (!pgPatientIdToNumber.has(p.id) && usedNumbers.has(assignedNumber)) {
          const original = assignedNumber;
          assignedNumber = formatNextPatientNumber(usedNumbers);
          patientStat.collisionsResolved += 1;
          patientCollisions.push({
            sourceDb: label,
            patientId: p.id,
            name: p.name,
            tenantId: p.tenantId,
            originalNumber: original,
            assignedNumber,
          });
        } else {
          usedNumbers.add(assignedNumber);
        }

        await tx.patient.upsert({
          where: { id: p.id },
          update: {
            tenantId: p.tenantId,
            patientNumber: assignedNumber,
            name: p.name,
            fatherName: toStr(p.fatherName),
            gender: p.gender,
            dateOfBirth: toDate(p.dateOfBirth),
            age: p.age === null || p.age === undefined ? null : toInt(p.age),
            phone: toStr(p.phone),
            whatsapp: toStr(p.whatsapp),
            email: toStr(p.email),
            address: toStr(p.address),
            city: toStr(p.city),
            occupation: toStr(p.occupation),
            chiefComplaint: toStr(p.chiefComplaint),
            medicalHistory: toStr(p.medicalHistory),
            familyHistory: toStr(p.familyHistory),
            allergies: toStr(p.allergies),
            currentMedicines: toStr(p.currentMedicines),
            previousTreatment: toStr(p.previousTreatment),
            notes: toStr(p.notes),
          },
          create: {
            id: p.id,
            tenantId: p.tenantId,
            patientNumber: assignedNumber,
            name: p.name,
            fatherName: toStr(p.fatherName),
            gender: p.gender,
            dateOfBirth: toDate(p.dateOfBirth),
            age: p.age === null || p.age === undefined ? null : toInt(p.age),
            phone: toStr(p.phone),
            whatsapp: toStr(p.whatsapp),
            email: toStr(p.email),
            address: toStr(p.address),
            city: toStr(p.city),
            occupation: toStr(p.occupation),
            chiefComplaint: toStr(p.chiefComplaint),
            medicalHistory: toStr(p.medicalHistory),
            familyHistory: toStr(p.familyHistory),
            allergies: toStr(p.allergies),
            currentMedicines: toStr(p.currentMedicines),
            previousTreatment: toStr(p.previousTreatment),
            notes: toStr(p.notes),
            createdAt: toDate(p.createdAt) ?? new Date(),
          },
        });
        patientStat.insertedOrUpserted += 1;
      }
    }

    // 5. Migrate Visits (primary + secondary, deduplicated by id)
    const seenVisitIds = new Set<string>();
    for (const [label, rows] of [
      ["primary", pVisits],
      ["secondary", sVisits],
    ] as const) {
      for (const v of rows) {
        if (seenVisitIds.has(v.id)) {
          if (label === "secondary") visitStat.duplicatesSkipped += 1;
          continue;
        }
        seenVisitIds.add(v.id);

        await tx.visit.upsert({
          where: { id: v.id },
          update: {
            tenantId: v.tenantId,
            patientId: v.patientId,
            doctorId: v.doctorId,
            visitNumber: toInt(v.visitNumber, 1),
            visitDate: toDate(v.visitDate) ?? new Date(),
            chiefComplaint: toStr(v.chiefComplaint),
            symptoms: toStr(v.symptoms),
            diagnosis: toStr(v.diagnosis),
            notes: toStr(v.notes),
          },
          create: {
            id: v.id,
            tenantId: v.tenantId,
            patientId: v.patientId,
            doctorId: v.doctorId,
            visitNumber: toInt(v.visitNumber, 1),
            visitDate: toDate(v.visitDate) ?? new Date(),
            chiefComplaint: toStr(v.chiefComplaint),
            symptoms: toStr(v.symptoms),
            diagnosis: toStr(v.diagnosis),
            notes: toStr(v.notes),
            createdAt: toDate(v.createdAt) ?? new Date(),
          },
        });
        visitStat.insertedOrUpserted += 1;
      }
    }

    // 6. Migrate Prescriptions (primary + secondary, collision-safe prescriptionNumber)
    const tenantRxNumbers = new Map<string, Set<string>>();
    const existingPgRx = await tx.prescription.findMany({
      select: { id: true, tenantId: true, prescriptionNumber: true },
    });
    const pgRxIdToNumber = new Map<string, string>();
    for (const er of existingPgRx) {
      pgRxIdToNumber.set(er.id, er.prescriptionNumber);
      if (!tenantRxNumbers.has(er.tenantId)) {
        tenantRxNumbers.set(er.tenantId, new Set());
      }
      tenantRxNumbers.get(er.tenantId)!.add(er.prescriptionNumber);
    }

    const seenRxIds = new Set<string>();
    for (const [label, rows] of [
      ["primary", pRx],
      ["secondary", sRx],
    ] as const) {
      for (const rx of rows) {
        if (seenRxIds.has(rx.id)) {
          if (label === "secondary") rxStat.duplicatesSkipped += 1;
          continue;
        }
        seenRxIds.add(rx.id);

        if (!tenantRxNumbers.has(rx.tenantId)) {
          tenantRxNumbers.set(rx.tenantId, new Set());
        }
        const usedNumbers = tenantRxNumbers.get(rx.tenantId)!;

        let assignedNumber =
          pgRxIdToNumber.get(rx.id) ?? String(rx.prescriptionNumber);
        if (!pgRxIdToNumber.has(rx.id) && usedNumbers.has(assignedNumber)) {
          const original = assignedNumber;
          assignedNumber = formatNextPrescriptionNumber(usedNumbers);
          rxStat.collisionsResolved += 1;
          prescriptionCollisions.push({
            sourceDb: label,
            prescriptionId: rx.id,
            tenantId: rx.tenantId,
            originalNumber: original,
            assignedNumber,
          });
        } else {
          usedNumbers.add(assignedNumber);
        }

        await tx.prescription.upsert({
          where: { id: rx.id },
          update: {
            tenantId: rx.tenantId,
            patientId: rx.patientId,
            doctorId: rx.doctorId,
            visitId: toStr(rx.visitId),
            prescriptionNumber: assignedNumber,
            prescriptionDate: toDate(rx.prescriptionDate) ?? new Date(),
            chiefComplaint: toStr(rx.chiefComplaint),
            symptoms: toStr(rx.symptoms),
            clinicalNotes: toStr(rx.clinicalNotes),
            generalInstructions: toStr(rx.generalInstructions),
            followUpDays:
              rx.followUpDays === null || rx.followUpDays === undefined
                ? null
                : toInt(rx.followUpDays),
            followUpDate: toDate(rx.followUpDate),
          },
          create: {
            id: rx.id,
            tenantId: rx.tenantId,
            patientId: rx.patientId,
            doctorId: rx.doctorId,
            visitId: toStr(rx.visitId),
            prescriptionNumber: assignedNumber,
            prescriptionDate: toDate(rx.prescriptionDate) ?? new Date(),
            chiefComplaint: toStr(rx.chiefComplaint),
            symptoms: toStr(rx.symptoms),
            clinicalNotes: toStr(rx.clinicalNotes),
            generalInstructions: toStr(rx.generalInstructions),
            followUpDays:
              rx.followUpDays === null || rx.followUpDays === undefined
                ? null
                : toInt(rx.followUpDays),
            followUpDate: toDate(rx.followUpDate),
            createdAt: toDate(rx.createdAt) ?? new Date(),
          },
        });
        rxStat.insertedOrUpserted += 1;
      }
    }

    // 7. Migrate PrescriptionItems (remapping medicineId via medicine name if consolidated)
    const seenRxItemIds = new Set<string>();
    const rxItemBatch: Array<{
      id: string;
      prescriptionId: string;
      medicineId: string | null;
      medicineName: string;
      potency: string;
      form: string | null;
      dose: string | null;
      frequency: string | null;
      duration: string | null;
      instructions: string | null;
      notes: string | null;
      sortOrder: number;
    }> = [];
    for (const [label, rows] of [
      ["primary", pRxItems],
      ["secondary", sRxItems],
    ] as const) {
      for (const item of rows) {
        if (seenRxItemIds.has(item.id)) {
          if (label === "secondary") rxItemStat.duplicatesSkipped += 1;
          continue;
        }
        seenRxItemIds.add(item.id);

        const sourceMedName =
          (item.medicineId ? sourceMedIdToName.get(item.medicineId) : null) ||
          String(item.medicineName || "").trim();
        const mappedMedId = sourceMedName
          ? medicineNameToPgId.get(sourceMedName.toLowerCase()) ?? null
          : null;

        rxItemBatch.push({
          id: item.id,
          prescriptionId: item.prescriptionId,
          medicineId: mappedMedId,
          medicineName: item.medicineName,
          potency: item.potency,
          form: toStr(item.form),
          dose: toStr(item.dose),
          frequency: toStr(item.frequency),
          duration: toStr(item.duration),
          instructions: toStr(item.instructions),
          notes: toStr(item.notes),
          sortOrder: toInt(item.sortOrder, 0),
        });
      }
    }
    if (rxItemBatch.length > 0) {
      await tx.prescriptionItem.createMany({
        data: rxItemBatch,
        skipDuplicates: true,
      });
    }
    rxItemStat.insertedOrUpserted = rxItemBatch.length;

    // 8. Migrate RegistrationRequests, SystemBootstrap, AuditLogs
    const seenReqIds = new Set<string>();
    for (const [label, rows] of [
      ["primary", pRegReqs],
      ["secondary", sRegReqs],
    ] as const) {
      for (const req of rows) {
        if (seenReqIds.has(req.id)) {
          if (label === "secondary") regStat.duplicatesSkipped += 1;
          continue;
        }
        seenReqIds.add(req.id);
        await tx.registrationRequest.upsert({
          where: { id: req.id },
          update: {
            status: toStr(req.status) ?? "PENDING",
            reviewedBy: toStr(req.reviewedBy),
            reviewedAt: toDate(req.reviewedAt),
            rejectionReason: toStr(req.rejectionReason),
          },
          create: {
            id: req.id,
            uid: req.uid,
            doctorId: req.doctorId,
            tenantId: req.tenantId,
            fullName: req.fullName,
            email: req.email,
            googleEmail: toStr(req.googleEmail),
            phone: toStr(req.phone),
            qualifications: toStr(req.qualifications),
            registrationNumber: toStr(req.registrationNumber),
            clinicName: req.clinicName,
            clinicAddress: toStr(req.clinicAddress),
            country: toStr(req.country),
            emailVerified: toBool(req.emailVerified, false),
            status: toStr(req.status) ?? "PENDING",
            submittedAt: toDate(req.submittedAt) ?? new Date(),
            reviewedBy: toStr(req.reviewedBy),
            reviewedAt: toDate(req.reviewedAt),
            rejectionReason: toStr(req.rejectionReason),
          },
        });
        regStat.insertedOrUpserted += 1;
      }
    }

    const bootRow = pBootstrap[0] ?? sBootstrap[0];
    if (bootRow) {
      await tx.systemBootstrap.upsert({
        where: { id: bootRow.id || "bootstrap_singleton" },
        update: {},
        create: {
          id: bootRow.id || "bootstrap_singleton",
          initialized: toBool(bootRow.initialized, false),
          superAdminUid: toStr(bootRow.superAdminUid),
          superAdminDoctorId: toStr(bootRow.superAdminDoctorId),
          initializedAt: toDate(bootRow.initializedAt),
        },
      });
      bootStat.insertedOrUpserted += 1;
    } else {
      await tx.systemBootstrap.upsert({
        where: { id: "bootstrap_singleton" },
        update: {},
        create: { id: "bootstrap_singleton", initialized: false },
      });
      bootStat.insertedOrUpserted += 1;
    }

    const seenAuditIds = new Set<string>();
    for (const [label, rows] of [
      ["primary", pAuditLogs],
      ["secondary", sAuditLogs],
    ] as const) {
      for (const a of rows) {
        if (seenAuditIds.has(a.id)) {
          if (label === "secondary") auditStat.duplicatesSkipped += 1;
          continue;
        }
        seenAuditIds.add(a.id);
        await tx.auditLog.upsert({
          where: { id: a.id },
          update: {},
          create: {
            id: a.id,
            actorUid: a.actorUid,
            targetUid: toStr(a.targetUid),
            eventType: a.eventType,
            outcome: toStr(a.outcome) ?? "SUCCESS",
            metadata: toStr(a.metadata),
            ipAddress: toStr(a.ipAddress),
            createdAt: toDate(a.createdAt) ?? new Date(),
          },
        });
        auditStat.insertedOrUpserted += 1;
      }
    }
      },
      { maxWait: 30000, timeout: 180000 }
    );

    // 9. Verify PostgreSQL target counts & FK integrity
    tenantStat.targetPostgreSQLCount = await prisma.tenant.count();
    doctorStat.targetPostgreSQLCount = await prisma.doctor.count();
    regStat.targetPostgreSQLCount = await prisma.registrationRequest.count();
    bootStat.targetPostgreSQLCount = await prisma.systemBootstrap.count();
    auditStat.targetPostgreSQLCount = await prisma.auditLog.count();
    medStat.targetPostgreSQLCount = await prisma.medicine.count();
    potStat.targetPostgreSQLCount = await prisma.potency.count();
    formStat.targetPostgreSQLCount = await prisma.medicineForm.count();
    doseStat.targetPostgreSQLCount = await prisma.dose.count();
    freqStat.targetPostgreSQLCount = await prisma.frequency.count();
    instrStat.targetPostgreSQLCount = await prisma.instruction.count();
    rubricStat.targetPostgreSQLCount = await prisma.repertoryRubric.count();
    patientStat.targetPostgreSQLCount = await prisma.patient.count();
    visitStat.targetPostgreSQLCount = await prisma.visit.count();
    rxStat.targetPostgreSQLCount = await prisma.prescription.count();
    rxItemStat.targetPostgreSQLCount = await prisma.prescriptionItem.count();

    const superAdminDoc = await prisma.doctor.findFirst({
      where: { role: "SUPER_ADMIN", active: true },
      select: {
        email: true,
        role: true,
        accountStatus: true,
        active: true,
        firebaseUid: true,
      },
    });

    const disabledLegacyAccounts = await prisma.doctor.findMany({
      where: { email: { in: Array.from(LEGACY_DISABLED_EMAILS) } },
      select: { email: true, active: true, status: true, accountStatus: true },
    });

    const orphanRxItems = await prisma.prescriptionItem.count({
      where: {
        AND: [
          { medicineId: { not: null } },
          { medicine: { is: null } },
        ],
      },
    });

    const report: ReconciliationReport = {
      timestamp: new Date().toISOString(),
      primaryDbPath,
      secondaryDbPath,
      backups,
      dryRun: false,
      superAdminAccount: superAdminDoc,
      disabledLegacyAccounts,
      patientCollisions,
      prescriptionCollisions,
      tables: Object.values(stats),
      fkIntegrityOk: orphanRxItems === 0,
      warnings,
    };

    const reportFile = path.resolve(
      cwd,
      options.reportPath ?? path.join(".backups", "migration-reconciliation-report.json")
    );
    fs.mkdirSync(path.dirname(reportFile), { recursive: true });
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), "utf8");

    return report;
  } finally {
    primarySqlite?.close();
    secondarySqlite?.close();
    await prisma.$disconnect();
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const report = await runSqliteToPostgresMigration({ dryRun });
  console.log("=== HomeoRx SQLite -> PostgreSQL Reconciliation Report ===");
  console.log(`Timestamp: ${report.timestamp}`);
  console.log(`Backups Created: ${report.backups.length}`);
  console.log(
    `Super Admin: ${
      report.superAdminAccount
        ? `${report.superAdminAccount.email} (${report.superAdminAccount.role}, ${report.superAdminAccount.accountStatus}, active=${report.superAdminAccount.active})`
        : "NONE"
    }`
  );
  console.log(
    `Disabled Legacy Accounts: ${report.disabledLegacyAccounts
      .map((a) => `${a.email}[active=${a.active},${a.accountStatus}]`)
      .join(", ")}`
  );
  console.log(`Patient Collisions Resolved: ${report.patientCollisions.length}`);
  console.log(
    `Prescription Collisions Resolved: ${report.prescriptionCollisions.length}`
  );
  console.log(`FK Integrity OK: ${report.fkIntegrityOk}`);
  console.table(report.tables);
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith("migrate-sqlite-to-postgres.ts");

if (isMain) {
  main().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}
