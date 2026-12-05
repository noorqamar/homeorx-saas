import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireApprovedDoctor } from "@/lib/rbac";

export async function GET() {
  try {
    const session = await requireApprovedDoctor();
    const passkeys = await db.webAuthnCredential.findMany({
      where: { doctorId: session.doctor.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        label: true,
        deviceType: true,
        backedUp: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });

    let recoveryCodesRemaining = 0;
    if (session.doctor.recoveryCodesHashed) {
      try {
        const parsed = JSON.parse(session.doctor.recoveryCodesHashed);
        if (Array.isArray(parsed)) recoveryCodesRemaining = parsed.length;
      } catch {
        recoveryCodesRemaining = 0;
      }
    }

    return NextResponse.json({
      mfaEnabled: passkeys.length > 0 || Boolean(session.doctor.totpEnabled),
      totpEnabled: Boolean(session.doctor.totpEnabled),
      recoveryCodesRemaining,
      passkeys,
    });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json({ error: err?.message || "Unauthorized" }, { status });
  }
}
