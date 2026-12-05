import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  decryptMfaSecret,
  encryptMfaSecret,
  generateRecoveryCodes,
  hashRecoveryCodes,
  verifyTotpCode,
} from "@/lib/mfa";
import { assertSameOriginRequest, getClientIp, requireApprovedDoctor } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  try {
    const session = await requireApprovedDoctor();
    if (session.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(session.doctor.email)) {
      return NextResponse.json({ error: "Forbidden: Super Admin identity lock." }, { status: 403 });
    }

    const body = await request.json();
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    if (!code) {
      return NextResponse.json({ error: "6-digit authenticator code is required." }, { status: 400 });
    }

    const latestSetup = await db.authChallenge.findFirst({
      where: {
        doctorId: session.doctor.id,
        purpose: "totp_setup",
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!latestSetup) {
      return NextResponse.json(
        { error: "Authenticator setup session expired. Please generate a new setup key." },
        { status: 400 }
      );
    }

    const secret = decryptMfaSecret(latestSetup.challenge);
    if (!verifyTotpCode(secret, code)) {
      return NextResponse.json(
        { error: "Invalid 6-digit authenticator code. Please check your device time and try again." },
        { status: 400 }
      );
    }

    await db.authChallenge.update({
      where: { id: latestSetup.id },
      data: { consumedAt: new Date() },
    });

    const recoveryCodes = generateRecoveryCodes(8);
    const hashed = hashRecoveryCodes(recoveryCodes);

    const now = new Date();
    await db.doctor.update({
      where: { id: session.doctor.id },
      data: {
        totpEnabled: true,
        totpSecretEncrypted: encryptMfaSecret(secret),
        recoveryCodesHashed: JSON.stringify(hashed),
        tokenVersion: { increment: 1 },
        revokedAt: now,
        mfaLastVerifiedAt: now,
      },
    });
    await createSession(session.doctor.id, { mfaVerified: true });

    await recordAuditLog({
      actorUid: session.actorUid,
      targetUid: session.actorUid,
      eventType: "MFA_TOTP_ENABLED",
      outcome: "SUCCESS",
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      recoveryCodes,
    });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 400;
    return NextResponse.json({ error: err?.message || "Failed to enable TOTP." }, { status });
  }
}
