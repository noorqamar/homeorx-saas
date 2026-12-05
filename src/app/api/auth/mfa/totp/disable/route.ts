import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  consumeRecoveryCode,
  decryptMfaSecret,
  verifyAndConsumeTotpCode,
} from "@/lib/mfa";
import { assertSameOriginRequest, getClientIp, requireApprovedDoctor } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  try {
    const session = await requireApprovedDoctor();
    if (!session.doctor.totpEnabled || !session.doctor.totpSecretEncrypted) {
      return NextResponse.json({ success: true });
    }

    const body = await request.json().catch(() => ({}));
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    if (!code) {
      return NextResponse.json(
        { error: "Current 6-digit authenticator code or recovery code is required to disable TOTP." },
        { status: 400 }
      );
    }

    const secret = decryptMfaSecret(session.doctor.totpSecretEncrypted);
    const validTotp = await verifyAndConsumeTotpCode(session.doctor.id, secret, code);
    const validRecovery = validTotp
      ? false
      : await consumeRecoveryCode(session.doctor.id, code);

    if (!validTotp && !validRecovery) {
      return NextResponse.json(
        { error: "Invalid authenticator or recovery code." },
        { status: 403 }
      );
    }

    const now = new Date();
    const passkeyCount = await db.webAuthnCredential.count({
      where: { doctorId: session.doctor.id },
    });

    await db.doctor.update({
      where: { id: session.doctor.id },
      data: {
        totpEnabled: false,
        totpSecretEncrypted: null,
        recoveryCodesHashed: null,
        tokenVersion: { increment: 1 },
        revokedAt: now,
      },
    });

    await createSession(session.doctor.id, { mfaVerified: passkeyCount > 0 });

    await recordAuditLog({
      actorUid: session.actorUid,
      targetUid: session.actorUid,
      eventType: "MFA_TOTP_DISABLED",
      outcome: "SUCCESS",
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json({ error: err?.message || "Forbidden" }, { status });
  }
}
