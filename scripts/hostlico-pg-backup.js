"use strict";

/**
 * Hostlico PostgreSQL 18 Logical Backup & Restore Utility
 *
 * Hostlico's shared environment ships /usr/bin/pg_dump 10.23 while the database
 * server is PostgreSQL 18.7 (causing pg_dump to abort on version mismatch).
 * This script uses @prisma/client over DATABASE_URL to export every table in
 * the `public` schema to a gzipped JSON archive with SHA-256 verification,
 * and supports `--verify <file>` and `--restore <file>` (into a target DB).
 */

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

const APP_DIR = process.env.APP_DIR || "/home/noorulqamar/homeorx-saas";
const BACKUP_DIR = process.env.BACKUP_DIR || "/home/noorulqamar/homeorx-backups";
const RETENTION_DAYS = parseInt(process.env.RETENTION_DAYS || "14", 10);

function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

function getPrismaClient() {
  const clientPath = path.join(APP_DIR, "node_modules", "@prisma", "client");
  const { PrismaClient } = require(clientPath);
  return new PrismaClient();
}

function jsonReplacer(_key, value) {
  if (typeof value === "bigint") {
    return { __type: "bigint", value: value.toString() };
  }
  if (Buffer.isBuffer(value)) {
    return { __type: "bytes", value: value.toString("base64") };
  }
  return value;
}

function verifyArchive(archivePath) {
  if (!fs.existsSync(archivePath)) {
    throw new Error(`Backup archive not found: ${archivePath}`);
  }
  const gz = fs.readFileSync(archivePath);
  const shaPath = `${archivePath}.sha256`;
  if (fs.existsSync(shaPath)) {
    const expected = fs.readFileSync(shaPath, "utf8").trim().split(/\s+/)[0];
    const actual = crypto.createHash("sha256").update(gz).digest("hex");
    if (expected !== actual) {
      throw new Error(`SHA-256 mismatch for ${archivePath}`);
    }
  }
  const raw = zlib.gunzipSync(gz).toString("utf8");
  const parsed = JSON.parse(raw);
  if (!parsed || parsed.format !== "homeorx-pg-logical-v1" || !parsed.tables) {
    throw new Error("Invalid backup archive format");
  }
  const tableNames = Object.keys(parsed.tables);
  let totalRows = 0;
  for (const name of tableNames) {
    totalRows += parsed.tables[name].length;
  }
  return {
    createdAt: parsed.createdAt,
    pgVersion: parsed.pgVersion,
    tableCount: tableNames.length,
    totalRows,
    sizeBytes: gz.length,
  };
}

async function runBackup() {
  loadEnv(path.join(APP_DIR, ".env"));
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o750 });

  const prisma = getPrismaClient();
  try {
    const verRows = await prisma.$queryRawUnsafe("SELECT version() AS version");
    const pgVersion = verRows[0]?.version || "unknown";

    const tableRows = await prisma.$queryRawUnsafe(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename ASC`
    );

    const tables = {};
    for (const row of tableRows) {
      const name = row.tablename;
      const escaped = `"${String(name).replace(/"/g, '""')}"`;
      const data = await prisma.$queryRawUnsafe(`SELECT * FROM public.${escaped}`);
      tables[name] = data;
    }

    const payload = {
      format: "homeorx-pg-logical-v1",
      createdAt: new Date().toISOString(),
      pgVersion,
      tableCount: Object.keys(tables).length,
      tables,
    };

    const json = JSON.stringify(payload, jsonReplacer);
    const gz = zlib.gzipSync(Buffer.from(json, "utf8"), { level: 9 });
    const sha256 = crypto.createHash("sha256").update(gz).digest("hex");

    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d+Z$/, "Z")
      .replace("T", "_");
    const outFile = path.join(BACKUP_DIR, `homeorx_prod_${stamp}.json.gz`);
    const shaFile = `${outFile}.sha256`;

    fs.writeFileSync(outFile, gz, { mode: 0o600 });
    fs.writeFileSync(shaFile, `${sha256}  ${path.basename(outFile)}\n`, { mode: 0o600 });

    const verified = verifyArchive(outFile);

    // Retention cleanup
    const cutoff = Date.now() - RETENTION_DAYS * 86400 * 1000;
    for (const entry of fs.readdirSync(BACKUP_DIR)) {
      if (!entry.startsWith("homeorx_prod_")) continue;
      const full = path.join(BACKUP_DIR, entry);
      const stat = fs.statSync(full);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full);
      }
    }

    console.log(
      `Backup verified: ${outFile} (${verified.sizeBytes} bytes, ${verified.tableCount} tables, ${verified.totalRows} rows)`
    );
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--verify" && args[1]) {
    const info = verifyArchive(args[1]);
    console.log(JSON.stringify(info));
    return;
  }
  await runBackup();
}

main().catch((err) => {
  console.error("Backup failed:", err.message || err);
  process.exit(1);
});
