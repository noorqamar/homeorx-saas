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

/**
 * Appends safe serverless connection timeouts to PostgreSQL URLs when absent
 * so Neon compute cold wake-ups do not fail prematurely at Prisma's 5s default.
 */
export function buildServerlessDatabaseUrl(rawUrl?: string): string | undefined {
  const url = rawUrl?.trim();
  if (!url) return undefined;
  if (url.startsWith("file:") || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "15");
    }
    if (!parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", "15");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export function isDatabaseQuotaExceededError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || "").toLowerCase();
  const code = String((err as any)?.code || (err as any)?.errorCode || "");
  return code === "53000" || msg.includes("exceeded the quota");
}

export function isTransientDatabaseError(err: unknown): boolean {
  if (isDatabaseQuotaExceededError(err)) return false;
  const code = String((err as any)?.code || (err as any)?.errorCode || "");
  const msg = String((err as any)?.message || err || "").toLowerCase();
  return (
    code === "P1001" ||
    code === "P1002" ||
    code === "P1008" ||
    code === "P1017" ||
    msg.includes("can't reach database server") ||
    msg.includes("connection closed") ||
    msg.includes("server has closed the connection") ||
    msg.includes("timed out")
  );
}

/**
 * Retries a database operation once on transient pooler/cold-start errors.
 * Never retries quota exhaustion or application/validation errors.
 */
export async function withDbRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientDatabaseError(err)) {
        await new Promise((r) => setTimeout(r, 250 * attempt));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function createPrismaClient(): PrismaClient {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    console.warn(
      "[HomeoRx DB] DATABASE_URL is not set. Configure a PostgreSQL connection string before executing database queries."
    );
  } else if (rawUrl.startsWith("file:")) {
    console.warn(
      "[HomeoRx DB] DATABASE_URL starts with 'file:', which is incompatible with the PostgreSQL Prisma provider."
    );
  }

  const url = buildServerlessDatabaseUrl(rawUrl);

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
