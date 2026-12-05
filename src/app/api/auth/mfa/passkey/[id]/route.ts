import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { assertSameOriginRequest, getClientIp, requireApprovedDoctor } from "@/lib/rbac";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  try {
    const session = await requireApprovedDoctor();
    const { id } = await context.params;
    const deleted = await db.webAuthnCredential.deleteMany({
      where: { id, doctorId: session.doctor.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Passkey not found." }, { status: 404 });
    }

    const now = new Date();
    const remainingPasskeys = await db.webAuthnCredential.count({
      where: { doctorId: session.doctor.id },
    });

    await db.doctor.update({
      where: { id: session.doctor.id },
      data: {
        tokenVersion: { increment: 1 },
        revokedAt: now,
      },
    });

    await createSession(session.doctor.id, {
      mfaVerified: remainingPasskeys > 0 || Boolean(session.doctor.totpEnabled),
    });

    await recordAuditLog({
      actorUid: session.actorUid,
      targetUid: session.actorUid,
      eventType: "MFA_PASSKEY_REMOVED",
      outcome: "SUCCESS",
      metadata: { passkeyId: id },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json({ error: err?.message || "Forbidden" }, { status });
  }
}
