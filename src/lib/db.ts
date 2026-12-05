import { PrismaClient } from "@prisma/client";

/**
 * Authoritative PostgreSQL database connection layer (Vercel serverless-safe).
 *
 * Uses `DATABASE_URL` from environment variables (pooled Postgres / PgBouncer URL
 * recommended in serverless production, e.g. `?pgbouncer=true&connection_limit=1`).
 * Never falls back to ephemeral SQLite `/tmp/dev.db` or embedded base64 seed binaries.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  schemaMigrated: boolean | undefined;
};

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.warn(
      "[HomeoRx DB] DATABASE_URL is not set. Configure a PostgreSQL connection string before executing database queries."
    );
  } else if (url.startsWith("file:")) {
    console.warn(
      "[HomeoRx DB] DATABASE_URL starts with 'file:', which is incompatible with the PostgreSQL Prisma provider."
    );
  }

  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Reuse PrismaClient across hot reloads in development and warm invocations in serverless runtimes.
 */
export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = db;

/**
 * Schema lifecycle is managed by Prisma Migrations (`npx prisma migrate deploy`).
 * Retained as a fast idempotent no-op for existing server-action call sites.
 */
export async function ensureDbSchema(): Promise<void> {
  if (globalForPrisma.schemaMigrated) return;
  globalForPrisma.schemaMigrated = true;
}
