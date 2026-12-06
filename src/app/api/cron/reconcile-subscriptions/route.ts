import { NextRequest, NextResponse } from "next/server";
import { reconcileExpiredSubscriptions } from "@/lib/subscription";
import { requireSuperAdmin } from "@/lib/rbac";
import { constantTimeCompare } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";

  if (cronSecret && constantTimeCompare(authHeader, `Bearer ${cronSecret}`)) {
    const result = await reconcileExpiredSubscriptions();
    return NextResponse.json({ ok: true, ...result });
  }

  try {
    await requireSuperAdmin();
    const result = await reconcileExpiredSubscriptions();
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
