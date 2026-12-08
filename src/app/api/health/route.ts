import { NextResponse } from "next/server";
import { db, isDatabaseQuotaExceededError } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        latencyMs: Date.now() - startedAt,
      },
      { status: 200 }
    );
  } catch (err) {
    const quotaExceeded = isDatabaseQuotaExceededError(err);
    return NextResponse.json(
      {
        status: "degraded",
        database: quotaExceeded ? "quota_exceeded" : "unreachable",
        latencyMs: Date.now() - startedAt,
      },
      { status: 503 }
    );
  }
}
